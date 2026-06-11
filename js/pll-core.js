/* ============================================================
   pll-core.js — model + simulation engine for the six PLL
   architectures. Single implementation of every equation in
   SPEC.md. All pages' chart scripts call ONLY this API.
   Loaded as a global `PLL`. No dependencies.
   ============================================================ */
var PLL = (function () {
  "use strict";
  var TAU = 2 * Math.PI;
  var C_HP = 1 / Math.sqrt(16 * Math.PI);   // ≈0.141, first-order-high-pass constant

  // ---- baseline parameters (the canonical 20-GHz example) ----
  var defaults = {
    f0: 20e9,          // VCO/output frequency [Hz]
    fref: 1e9,         // reference frequency [Hz]
    N: 20,             // multiplication / subharmonic ratio
    fBW: 2e6,          // PLL loop bandwidth [Hz]
    sigmaC2C: 30e-15,  // free-running VCO cycle-to-cycle jitter [s] (30 fs)
    sigmaIn: 60e-15,   // input-referred jitter scale at fBW=defaults.fBW [s]
    sigmaInj: 3e-15,   // injection-path EXTRA jitter (pulser), sets in-band floor [s]
    Q: 10,             // tank quality factor
    IinjOverIosc: 0.50,// injection / oscillation current ratio (→ f_L≈25 MHz at N=20, paper chip A)
    dFreq: 0,          // Δf free-run vs injection-harmonic offset [Hz]
    Aff: 3,            // AFPLL feedforward correction factor
    betaFpec: 4,       // FPEC effective-BW boost
    rMux: 1.0,         // MDLL mux-mismatch factor (1 = ideal)
    pulseW: 0.5,       // injection pulse width / Tvco
    thetaSkew: 0,      // injection timing skew -> θ0 [rad]
    injEnable: true,
    fLoverride: null,  // if set, use this f_L [Hz] directly (else from Eq.7)
    refWhiteFloor_dBc: -150, // reference white phase-noise floor [dBc/Hz]
    refSpur_dBc: -46,  // injection/reference spur level
    // --- FIR fractional-N (Kong & Razavi 2018) ---
    firBWfrac: 0.25,   // enabled loop BW as a fraction of f_ref (paper: BW≈f_ref/4)
    firRej_dB: 62,     // FIR ΔΣ-noise rejection at f_ref/2 (paper: 62 dB)
    firTaps: 35,       // number of FIR taps
    firGin: 100,       // effective input-noise suppression (FIR+MSSF) for the optimum-BW model
    sigmaDSMbase: 20e-12, // unfiltered ΔΣ quantization jitter scale [s]
    seed: 12345
  };

  // ---------- deterministic PRNG (so plots are reproducible) ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussGen(seed) {
    var u = mulberry32(seed), s = null;
    return function () { // Box–Muller
      if (s !== null) { var v = s; s = null; return v; }
      var a = Math.sqrt(-2 * Math.log(u() + 1e-12)), b = TAU * u();
      s = a * Math.sin(b); return a * Math.cos(b);
    };
  }

  function merge(p) { var o = {}, k; for (k in defaults) o[k] = defaults[k]; if (p) for (k in p) o[k] = p[k]; return o; }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }

  // ============================================================
  // 1. Injection lock range — paper Eqs. (6),(7)
  // ============================================================
  function lockRange(p) {                       // returns ω_L [rad/s]
    p = merge(p);
    var w0 = TAU * p.f0;
    var r = p.IinjOverIosc / p.N;               // subharmonic: effective current /N
    r = clamp(r, 0, 0.999);
    return (w0 / (2 * p.Q)) * r / Math.sqrt(1 - r * r);
  }
  function fL(p) {                               // injection noise-shaping corner [Hz]
    p = merge(p);
    if (p.fLoverride) return p.fLoverride;
    return lockRange(p) / TAU;
  }

  // discrete per-pulse pull (AR pole) tied to lock range
  function aInj(p) { p = merge(p); return clamp(TAU * fL(p) / p.fref, 0, 0.98); }

  // ============================================================
  // 2. Effective VCO-suppression corner per architecture  (SPEC §3.1)
  // ============================================================
  function fcArch(arch, p) {
    p = merge(p);
    switch (arch) {
      case "conv":  return p.fBW;
      case "sspll": return p.fBW;                       // unchanged at fixed BW
      case "afpll": return (1 + p.Aff) * p.fBW;
      case "fpec":  return (1 + p.betaFpec) * p.fBW;
      case "mdll":  return p.fref;                       // reset rate (corner ~ f_ref)
      case "injpll":return p.injEnable ? Math.max(fL(p), p.fBW) : p.fBW;
      case "firfn": return p.firBWfrac * p.fref;          // FIR enables BW ≈ f_ref/4 (widest)
      default:      return p.fBW;
    }
  }

  // ============================================================
  // 3. Master formula  K_arch = σ_PLL,VCO / σ_VCO,c2c   (SPEC §3)
  // ============================================================
  function kArch(arch, p) {
    p = merge(p);
    if (arch === "mdll") return 0.5 * Math.sqrt(p.N * p.rMux);     // discrete-reset closed form
    return C_HP * Math.sqrt(p.f0 / fcArch(arch, p));
  }
  function sigmaVco(arch, p) { p = merge(p); return kArch(arch, p) * p.sigmaC2C; }

  function jitterRatioTable(p) {
    p = merge(p);
    var archs = ["conv", "sspll", "afpll", "fpec", "mdll", "injpll", "firfn"];
    var kc = kArch("conv", p);
    return archs.map(function (a) {
      var k = kArch(a, p);
      return { arch: a, K: k, rel: k / kc, sigma: k * p.sigmaC2C };
    });
  }

  // ============================================================
  // 4. Free-running VCO phase-noise PSD  (SPEC §2)
  // ============================================================
  function D_vco(p) { p = merge(p); return 0.5 * p.sigmaC2C * p.sigmaC2C * p.f0; } // diffusion
  function Sphi_vco(f, p) {                       // rad^2/Hz, one-sided
    p = merge(p); var D = D_vco(p);
    return (p.f0 * p.f0) * D / (f * f);           // = (2πf0)^2 D /(2πf)^2
  }
  // injection/reference source phase noise at the OUTPUT (×N^2), with white floor
  function Sphi_srcOut(f, p) {
    p = merge(p);
    var Dinj = 0.5 * p.sigmaInj * p.sigmaInj * p.fref;
    var slope = (p.N * p.fref) * (p.N * p.fref) * Dinj / (f * f); // = f0^2 Dinj/f^2 (×N^2 already)
    var white = Math.pow(10, p.refWhiteFloor_dBc / 10) * p.N * p.N;
    return slope + white;
  }
  function toDbc(Sphi) { return 10 * Math.log10(Math.max(Sphi, 1e-30) / 2); } // SSB L(f)

  // ============================================================
  // 5. Output phase-noise profile per architecture  (SPEC §5,§7)
  //    returns {f:[Hz], L:[dBc/Hz], free:[dBc/Hz], spurs:[{f,dBc}]}
  // ============================================================
  function phaseNoise(arch, p) {
    p = merge(p);
    var fcV = fcArch(arch, p);                    // VCO high-pass corner
    var fcI = (arch === "mdll") ? p.fref : fcV;   // floor pass corner
    var Gss = (arch === "sspll") ? 6.0 : (arch === "firfn") ? 8.0 : 1.0; // input-noise reduction
    var ffGain = (arch === "afpll") ? (1 + p.Aff) : (arch === "fpec") ? (1 + p.betaFpec) : 1;
    var dsmK = (arch === "firfn") ? Math.pow(10, -(p.firRej_dB - 30) / 10) : 0; // ΔΣ residual scale
    var npts = 240, f = new Array(npts), L = new Array(npts), free = new Array(npts);
    var fmin = 1e2, fmax = Math.min(2e9, p.f0 / 5);
    for (var i = 0; i < npts; i++) {
      var ff = fmin * Math.pow(fmax / fmin, i / (npts - 1));
      var Hv2 = (ff * ff) / (ff * ff + fcV * fcV);          // |HP|^2 on VCO
      var Hi2 = (fcI * fcI) / (ff * ff + fcI * fcI);        // |LP|^2 on floor
      var sVco = Hv2 * Sphi_vco(ff, p);
      // floor: reference/injection source ×N^2 + input PFD/CP (reduced by Gss/ffGain)
      var inFloor = Sphi_srcOut(ff, p) / (ffGain);
      var pdcp = Math.pow(10, (-145) / 10) * p.N * p.N / Gss; // PFD/CP white, ×N^2
      var sIn = Hi2 * (inFloor + pdcp);
      if (dsmK) {                                          // ΔΣ quantization residual (FIR-suppressed)
        var xr = ff / (p.fref / 2);                        // peaks toward f_ref/2
        sIn += 1.2e-7 * (p.N * p.N) * xr * xr * Math.exp(-xr * xr) * dsmK;
      }
      f[i] = ff; L[i] = toDbc(sVco + sIn); free[i] = toDbc(Sphi_vco(ff, p));
    }
    // spurs
    var spurs = [];
    if (arch === "injpll" && p.injEnable) spurs.push({ f: p.fref, dBc: p.refSpur_dBc });
    if (arch === "mdll") spurs.push({ f: p.fref, dBc: -50 + 10 * Math.log10(p.rMux) });
    if (arch === "firfn") spurs.push({ f: p.fref, dBc: -60 });   // reference spur (paper −60 dBc)
    return { f: f, L: L, free: free, spurs: spurs };
  }

  // ============================================================
  // 6. Adler / injection-pulling phase model (SPEC §6, Eq. A1)
  //    dθ/dt = Δω − ωL sinθ + nφ
  // ============================================================
  function adlerSim(p) {
    p = merge(p);
    var wL = lockRange(p), dW = TAU * p.dFreq;
    var pseudo = !!p.pseudoMode;
    var T = p.simTime || (50 / wL);                        // ~50 time-constants
    var n = 2000, dt = T / n;
    var g = gaussGen(p.seed);
    var thNoise = (p.thetaNoise != null ? p.thetaNoise : 0);
    var Tcyc = T / 4;                                       // pseudo wander period (illustrative)
    var t = new Array(n), th = new Array(n);
    var theta = (p.theta0 != null ? p.theta0 : 0.0), slips = 0, prev = theta;
    for (var i = 0; i < n; i++) {
      t[i] = i * dt; th[i] = theta;
      var dWi = dW;
      if (pseudo) {                                         // required φ>φmax: resonance wanders
        var ph = ((i * dt) % Tcyc) / Tcyc;                 // back & forth across the lock range
        dWi = (ph < 0.5 ? 1 : -1) * wL * 1.15;             // (paper Fig.14b)
      }
      var noise = thNoise ? thNoise * g() * Math.sqrt(1 / dt) : 0;
      theta += (dWi - wL * Math.sin(theta) + noise) * dt;
      if (Math.abs(theta - prev) > Math.PI) slips++;
      prev = theta;
    }
    var state = pseudo ? "pseudo" : (Math.abs(p.dFreq) > wL / TAU ? "unlocked" : "locked");
    var theta0 = Math.abs(p.dFreq) < wL / TAU ? Math.asin(clamp(dW / wL, -1, 1)) : null;
    return { t: t, theta: th, state: state, theta0: theta0, wL: wL, slips: slips };
  }

  // ============================================================
  // 7. VCO random-walk with periodic injection pulling (SPEC §6 A4)
  //    five cases: none, conv, inj, pllInj, mdll(ideal reset)
  //    x in seconds (timing jitter). update per VCO cycle, inject every N.
  // ============================================================
  function rwInjectionSim(p) {
    p = merge(p);
    var sigT = p.sigmaC2C / Math.SQRT2;            // per-cycle period jitter
    var Ncyc = p.rwCycles || 2400;
    var N = Math.max(2, Math.round(p.N));
    var aPll = clamp(TAU * p.fBW / p.f0, 0, 0.5);  // per-cycle PLL leak
    var aIn = aInj(p);                             // per-event injection pull
    var Tv = 1 / p.f0;
    var g = gaussGen(p.seed);
    var series = { none: [], conv: [], inj: [], pllInj: [], mdll: [] };
    var x = { none: 0, conv: 0, inj: 0, pllInj: 0, mdll: 0 };
    var tarr = [];
    for (var k = 0; k < Ncyc; k++) {
      var eta = sigT * g();                          // SAME noise draw for fair compare
      var injEvent = (k % N === 0);
      // none: pure random walk
      x.none += eta;
      // conv: per-cycle leaky integrator (loop)
      x.conv = (1 - aPll) * x.conv + eta;
      // inj: injection pull every N cycles (nonlinear sine pull), no freq loop
      x.inj += eta;
      if (injEvent) x.inj -= aIn * (Tv / TAU) * Math.sin(TAU * x.inj / Tv);
      // pllInj: both
      x.pllInj = (1 - aPll) * x.pllInj + eta;
      if (injEvent) x.pllInj -= aIn * (Tv / TAU) * Math.sin(TAU * x.pllInj / Tv);
      // mdll: ideal reset every N cycles
      x.mdll += eta;
      if (injEvent) x.mdll = 0;
      if (k % 2 === 0) {
        tarr.push(k);
        series.none.push(x.none * 1e12);  series.conv.push(x.conv * 1e12);
        series.inj.push(x.inj * 1e12);    series.pllInj.push(x.pllInj * 1e12);
        series.mdll.push(x.mdll * 1e12);
      }
    }
    function rms(a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length); }
    return {
      t: tarr, series: series,
      rms: { none: rms(series.none), conv: rms(series.conv), inj: rms(series.inj),
             pllInj: rms(series.pllInj), mdll: rms(series.mdll) }
    };
  }

  // ============================================================
  // 8. Jitter vs injection strength  (sweep a_inj 0→1)
  // ============================================================
  function jitterVsStrength(p) {
    p = merge(p);
    var sigT = p.sigmaC2C / Math.SQRT2, np = 60;
    var a = [], sigma = [], ratio = [], fl = [];
    for (var i = 0; i < np; i++) {
      var ai = 0.01 + 0.97 * i / (np - 1);
      var s = sigT * Math.sqrt(p.N / (ai * (2 - ai)));   // AR(1) steady-state, SPEC §3.3
      a.push(ai); sigma.push(s); ratio.push(s / p.sigmaC2C);
      fl.push(ai / TAU * p.fref);
    }
    return { a: a, sigma: sigma, ratio: ratio, fL: fl };
  }

  // lock range vs injection strength (Eq.7), sweep I_inj/I_osc
  function lockRangeVsStrength(p) {
    p = merge(p);
    var np = 60, r = [], fl = [], flN = [];
    for (var i = 0; i < np; i++) {
      var rr = 0.01 + 0.6 * i / (np - 1);
      r.push(rr);
      var re = clamp(rr / p.N, 0, 0.999);
      fl.push((TAU * p.f0 / (2 * p.Q) * re / Math.sqrt(1 - re * re)) / TAU);
      var reN = clamp(rr, 0, 0.999); // fundamental for reference
      flN.push((TAU * p.f0 / (2 * p.Q) * reN / Math.sqrt(1 - reN * reN)) / TAU);
    }
    return { r: r, fL_sub: fl, fL_fund: flN };
  }

  // ============================================================
  // 9. Optimum bandwidth with input noise  (SPEC §10)
  //    σ_total^2(fBW) = A/fBW + B·fBW + floor^2  (arch-modified)
  // ============================================================
  function totalJitterCurve(arch, p) {
    p = merge(p);
    var A0 = C_HP * C_HP * p.f0 * p.sigmaC2C * p.sigmaC2C;       // σ_VCO^2 = A/fBW (conv)
    var B0 = p.sigmaIn * p.sigmaIn / p.fBW;                       // σ_in^2 = B·fBW
    var A = A0, B = B0, floor2 = 0, vcoFixed = null;
    switch (arch) {
      case "conv":  break;
      case "sspll": B = B0 / 6.0; break;                          // input noise ↓
      case "afpll": A = A0 / (1 + p.Aff); break;
      case "fpec":  A = A0 / (1 + p.betaFpec); break;
      case "mdll":  vcoFixed = Math.pow(0.5 * Math.sqrt(p.N * p.rMux) * p.sigmaC2C, 2);
                    floor2 = Math.pow((p.rMux - 1) * 0.5 * p.sigmaC2C, 2); break; // mux DJ
      case "injpll":vcoFixed = Math.pow(kArch("injpll", p) * p.sigmaC2C, 2);
                    floor2 = Math.pow(p.N * p.sigmaInj, 2);        // injection-source floor ×N
                    if (Math.abs(p.dFreq) > fL(p)) floor2 += Math.pow(5 * p.N * p.sigmaInj, 2); // pseudo-lock blowup
                    B = B0 / 6.0; break;                           // input also suppressed inside f_L
      case "firfn": B = B0 / p.firGin;                             // FIR+MSSF suppress ΔΣ+input → BW can rise
                    floor2 = Math.pow(p.sigmaDSMbase * Math.pow(10, -p.firRej_dB / 20), 2); break; // ΔΣ residual
    }
    var np = 80, fbw = [], tot = [], vco = [], inp = [];
    var lo = p.fref / 2000;
    var hi = (arch === "firfn") ? p.firBWfrac * p.fref : p.fref / 20; // FIR breaks the f_ref/20 cap → f_ref/4
    for (var i = 0; i < np; i++) {
      var fb = lo * Math.pow(hi / lo, i / (np - 1));
      var sv2 = vcoFixed != null ? vcoFixed : A / fb;
      var si2 = B * fb;
      fbw.push(fb); vco.push(Math.sqrt(sv2)); inp.push(Math.sqrt(si2));
      tot.push(Math.sqrt(sv2 + si2 + floor2));
    }
    return { fBW: fbw, total: tot, vco: vco, inp: inp, A: A, B: B, floor2: floor2, vcoFixed: vcoFixed };
  }
  function optimumBW(arch, p) {
    var c = totalJitterCurve(arch, p);
    var im = 0; for (var i = 1; i < c.total.length; i++) if (c.total[i] < c.total[im]) im = i;
    return { fBWopt: c.fBW[im], sigmaTotalMin: c.total[im],
             sigmaVco: c.vco[im], sigmaIn: c.inp[im], curve: c };
  }

  // ============================================================
  // 10. Spur / deterministic-jitter model  (SPEC §8, paper Eq. 9)
  // ============================================================
  function spurModel(p) {
    p = merge(p);
    var wL = lockRange(p), flHz = wL / TAU;
    // pseudo-lock cyclic period (paper Eq.9): time for loop cap to charge/discharge
    // across the lock-range control-voltage swing ΔV = 2 f_L / K_VCO.
    var Cp = p.Cp || 50e-12, Kvco = p.Kvco || 0.9e9 /*Hz/V*/, Ipump = p.Ipump || 0.4e-3;
    var Ieff = (p.ieffFrac || 0.025) * Ipump;                 // 20–40%·... ≈few % under pseudo-lock
    var dV = 2 * flHz / Kvco;
    var Tcyc = 2 * Cp * dV / Ieff;                            // → ≈0.55 µs ⇒ ≈1.8 MHz (paper)
    var theta0 = Math.asin(clamp(TAU * p.dFreq / wL, -1, 1)) + p.thetaSkew;
    var wInjEff = wL * Math.cos(theta0);                      // ω_inj = ωL cosθ0 (Eq. A3)
    // deterministic jitter from timing skew + finite pulse width
    var djic = Math.abs(p.thetaSkew) / TAU / p.f0 * 1e12
             + (1 - p.pulseW) * 0.5 / p.f0 * 1e12 * 0.4;
    return {
      refSpur_dBc: p.refSpur_dBc,
      pseudoToneSpacing_Hz: 1 / Tcyc,
      Tcyc_s: Tcyc,
      wInjEff_Hz: wInjEff / TAU,
      theta0_deg: theta0 * 180 / Math.PI,
      djic_ps: djic,
      locked: Math.abs(p.dFreq) < flHz
    };
  }

  return {
    defaults: defaults, merge: merge, C_HP: C_HP,
    lockRange: lockRange, fL: fL, aInj: aInj, fcArch: fcArch,
    kArch: kArch, sigmaVco: sigmaVco, jitterRatioTable: jitterRatioTable,
    Sphi_vco: Sphi_vco, Sphi_srcOut: Sphi_srcOut, toDbc: toDbc, D_vco: D_vco,
    phaseNoise: phaseNoise, adlerSim: adlerSim, rwInjectionSim: rwInjectionSim,
    jitterVsStrength: jitterVsStrength, lockRangeVsStrength: lockRangeVsStrength,
    totalJitterCurve: totalJitterCurve, optimumBW: optimumBW, spurModel: spurModel,
    ARCHS: ["conv", "sspll", "afpll", "fpec", "mdll", "injpll", "firfn"],
    LABELS: { conv: "Conventional PLL", sspll: "SSPLL", afpll: "AFPLL", fpec: "Fast Phase-Error Corr.", mdll: "MDLL", injpll: "Injection-Locked PLL", firfn: "FIR Fractional-N PLL" },
    LABELS_ZH: { conv: "傳統 PLL", sspll: "SSPLL", afpll: "AFPLL", fpec: "快速相位誤差校正", mdll: "MDLL", injpll: "注入鎖定 PLL", firfn: "FIR 分數-N PLL" },
    // architecture colors — dark palette (default) and a higher-contrast light palette;
    // COLORS resolves to whichever matches the current <html data-theme>.
    COLORS_DARK:  { conv: "#9fb0c0", sspll: "#f2a65a", afpll: "#9b8cff", fpec: "#6fd3ff", mdll: "#7ee0c0", injpll: "#ff7eb6", firfn: "#c3e88d" },
    COLORS_LIGHT: { conv: "#5a6b7a", sspll: "#c8741a", afpll: "#6a4fd0", fpec: "#1f8fb0", mdll: "#1f9e76", injpll: "#d4448a", firfn: "#5a9a25" },
    get COLORS() {
      var lt = (typeof document !== "undefined") && document.documentElement &&
               document.documentElement.getAttribute("data-theme") === "light";
      return lt ? this.COLORS_LIGHT : this.COLORS_DARK;
    }
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = PLL;
