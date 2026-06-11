# Canonical Model Spec — Seven PLL Architectures Compared

> Single source of truth. Every page must use the notation, equations, numeric
> constants, and table cells defined here **verbatim**. Do not invent alternative
> symbols or numbers. All LaTeX below is the exact LaTeX the pages render with KaTeX
> (`$...$` inline, `$$...$$` display).

Author basis for the injection-locked architecture:
**Jri Lee and Huaide Wang, "Study of Subharmonically Injection-Locked PLLs," IEEE JSSC, vol. 44, no. 5, pp. 1539–1553, May 2009.**
PDF: https://cc.ee.ntu.edu.tw/~jrilee/publications/Subharmonic_PLL_J.pdf

---

## 0. The seven architectures (canonical order & labels)

| # | Short key | Full label |
|---|-----------|------------|
| 1 | `conv`    | Conventional PLL |
| 2 | `sspll`   | SSPLL / Sub-Sampling PLL |
| 3 | `afpll`   | AFPLL / Analog Feedforward PLL |
| 4 | `fpec`    | Fast Phase-Error Correction PLL / Switched-Loop-Filter PLL |
| 5 | `mdll`    | MDLL / Multiplying Delay-Locked Loop |
| 6 | `injpll`  | Injection-Locked PLL / Subharmonically Injection-Locked PLL |
| 7 | `firfn`   | FIR-Filtered Fractional-N PLL (Kong & Razavi 2018) — `09-fir-fractional-n.html` |

Architecture 6 is grounded in Lee & Wang 2009. **Injection-locked PLL ≠ MDLL, ≠ SSPLL,
≠ a bare injection-locked oscillator.** It is injection locking *and* a PLL feedback loop
operating simultaneously (paper Fig. 3(c)).

---

## 1. Notation (use these symbols everywhere)

| Symbol | LaTeX | Meaning |
|--------|-------|---------|
| $f_{0}$, $f_{\mathrm{out}}$ | `f_{0}` | VCO / output frequency |
| $T_{\mathrm{vco}}=1/f_0$ | `T_{\mathrm{vco}}` | VCO period |
| $f_{\mathrm{ref}}$ | `f_{\mathrm{ref}}` | reference frequency |
| $N=f_{\mathrm{out}}/f_{\mathrm{ref}}$ | `N` | multiplication / subharmonic ratio |
| $f_{\mathrm{BW}}$, $\omega_{\mathrm{BW}}=2\pi f_{\mathrm{BW}}$ | `f_{\mathrm{BW}}` | PLL loop bandwidth |
| $L(s)$ | `L(s)` | PLL open-loop gain |
| $\sigma_{\mathrm{VCO,c2c}}$ | `\sigma_{\mathrm{VCO,c2c}}` | free-running VCO cycle-to-cycle jitter (RMS) |
| $\sigma_{T}=\sigma_{\mathrm{VCO,c2c}}/\sqrt2$ | `\sigma_{T}` | per-period (absolute period) jitter |
| $\sigma_{\mathrm{PLL,VCO,arch}}$ | `\sigma_{\mathrm{PLL,VCO,arch}}` | output RMS jitter due to VCO noise, architecture *arch* |
| $S_{\phi,\mathrm{VCO}}(f)$ | `S_{\phi,\mathrm{VCO}}(f)` | free-running VCO phase-noise PSD |
| $\omega_{L}$, $f_{L}=\omega_L/2\pi$ | `\omega_{L}` | injection (one-sided) lock range |
| $\omega_{\mathrm{inj}}$ | `\omega_{\mathrm{inj}}` | effective injection noise-shaping corner ($\approx\omega_L$) |
| $\alpha_{\mathrm{inj}}$ | `\alpha_{\mathrm{inj}}` | per-pulse fractional phase-correction strength, $0\le\alpha_{\mathrm{inj}}\le1$ |
| $I_{\mathrm{inj}},I_{\mathrm{osc}}$ | `I_{\mathrm{inj}}` | injection / oscillation tank currents |
| $Q$ | `Q` | tank quality factor |
| $\Delta\omega=\omega_0-N\omega_{\mathrm{inj,src}}$ | `\Delta\omega` | free-run vs injection-harmonic frequency offset |
| $\phi_{\mathrm{VCO}},\phi_{\mathrm{inj}},\phi_{\mathrm{in}}$ | — | VCO / injection-source / PLL-input phase noise |
| $\sigma_{\mathrm{inj}}$ | `\sigma_{\mathrm{inj}}` | injection-source (reference-edge) RMS jitter |
| $T_{\mathrm{cyc}}$ | `T_{\mathrm{cyc}}` | pseudo-lock cyclic period |

---

## 2. Free-running VCO: c2c jitter ↔ phase noise (Page 2 core)

White-FM (random-walk phase) model. Free-running timing jitter is a Wiener process:
the variance added per VCO cycle is $\sigma_T^2$, so the **diffusion rate** is

$$ D = \sigma_T^2\, f_0 = \tfrac12\,\sigma_{\mathrm{VCO,c2c}}^2\, f_0 . $$

One-sided timing-jitter PSD of the free-running VCO:

$$ S_{x,\mathrm{VCO}}(f) = \frac{D}{(2\pi f)^2},\qquad
   S_{\phi,\mathrm{VCO}}(f) = (2\pi f_0)^2 S_{x,\mathrm{VCO}}(f) = \frac{(2\pi f_0)^2 D}{(2\pi f)^2}. $$

So free-running phase noise has the canonical $1/f^2$ slope (−20 dB/dec), and its level is
fixed by the **single number** $\sigma_{\mathrm{VCO,c2c}}$.

---

## 3. The universal VCO-jitter result (the spine of the whole site)

A PLL/correction loop imposes a **high-pass** transfer on VCO phase with effective corner
$f_c$. For a first-order high-pass $H_{\mathrm{hp}}(f)=\dfrac{jf/f_c}{1+jf/f_c}$:

$$ \sigma_{\mathrm{PLL,VCO}}^2=\int_0^\infty |H_{\mathrm{hp}}(f)|^2\,S_{x,\mathrm{VCO}}(f)\,df
   =\frac{D}{8\pi f_c}=\frac{\sigma_{\mathrm{VCO,c2c}}^2\, f_0}{16\pi f_c}. $$

**Master formula (memorize):**

$$ \boxed{\;\sigma_{\mathrm{PLL,VCO,arch}} = K_{\mathrm{arch}}\,\sigma_{\mathrm{VCO,c2c}},
   \qquad K_{\mathrm{arch}} = c_{\mathrm{arch}}\sqrt{\dfrac{f_0}{f_{c,\mathrm{arch}}}}\;} $$

with $c_{\mathrm{arch}}=\dfrac{1}{\sqrt{16\pi}}\approx0.141$ for first-order-high-pass
architectures, and a slightly different $c$ for **discrete-correction** architectures
(MDLL hard reset, injection pulling) given below. **The architecture changes
$f_{c,\mathrm{arch}}$ (and the constant), not the $\sqrt{f_0/f_c}$ scaling.**

This is the engine. `js/pll-core.js → kArch(arch, p)` must return exactly this.

### 3.1 Per-architecture effective corner $f_{c,\mathrm{arch}}$ and constant

| arch | $f_{c,\mathrm{arch}}$ | constant $c$ | one-line reason |
|------|-----------------------|--------------|-----------------|
| `conv`  | $f_{\mathrm{BW}}$ | $1/\sqrt{16\pi}$ | VCO high-pass corner = loop BW |
| `sspll` | $f_{\mathrm{BW}}$ | $1/\sqrt{16\pi}$ | **same VCO transfer at fixed BW**; SSPLL only lowers input-referred noise |
| `afpll` | $(1+A_{\mathrm{ff}})f_{\mathrm{BW}}$ | $1/\sqrt{16\pi}$ | feedforward extends effective VCO-suppression corner by $1{+}A_{\mathrm{ff}}$ |
| `fpec`  | $(1+\beta_{\mathrm{fpec}})f_{\mathrm{BW}}$ | $1/\sqrt{16\pi}$ | switched/fast correction transiently widens effective BW |
| `mdll`  | $\approx f_{\mathrm{ref}}$ | $\frac{1}{2}$ (reset) | random walk truncated every $N$ cycles ⇒ $K_{\mathrm{mdll}}\approx\frac{1}{2}\sqrt{N\,r_{\mathrm{mux}}}$ |
| `injpll`| $\approx f_{L}$ (lock range) | $1/\sqrt{16\pi}$ | injection pulling suppresses VCO phase up to $f_L$, typically $f_L\gg f_{\mathrm{BW}}$ |
| `firfn` | $\approx f_{\mathrm{REF}}/4$ | $1/\sqrt{16\pi}$ | FIR filters the fractional-N ΔΣ noise (62 dB) so the loop BW reaches $\approx f_{\mathrm{REF}}/4$ — the widest of all (Kong & Razavi 2018). $K\approx1.26$. Optimum-BW floor set by residual ΔΣ: $\sigma_{\Delta\Sigma}10^{-\mathrm{Rej}/20}$. "Enable wide BW" family, like SSPLL/AFPLL/FPEC but widest; targets ΔΣ noise specifically. Penalty: FIR delay-line power, XOR nonmonotonicity/folding, fractional spurs, resistor spread. |

Defaults for the site (used in plots/tables unless the user changes them in the simulator):
`A_ff = 3`, `β_fpec = 4`, `r_mux = 1` (ideal MDLL) up to `≈1.5` (mux mismatch),
injection: `f_L` from Eq. 7 with `I_inj/I_osc = 0.5, Q = 10, N = 20` ⇒ `f_L ≈ 25 MHz` (the paper's
chip-A 20-GHz lock range, ≈12.5·f_BW at the canonical point); `firfn`: `firBWfrac = 0.25` (`f_L = f_REF/4`),
`firRej = 62 dB`.

### 3.2 MDLL closed form (discrete reset, ideal)

Reset to a clean edge every $N$ cycles; between resets a random walk accumulates, variance
$k\sigma_T^2$ at cycle $k$. Averaging $k=1..N$:

$$ \sigma_{\mathrm{PLL,VCO,mdll}}\approx\sqrt{\tfrac{N+1}{2}}\;\sigma_T
   \approx \frac{\sqrt N}{2}\,\sigma_{\mathrm{VCO,c2c}}
   \;\Rightarrow\; K_{\mathrm{mdll}}\approx\tfrac12\sqrt N . $$

So MDLL's VCO jitter **grows as $\sqrt N$** and is set by the reset rate $f_{\mathrm{ref}}=f_0/N$,
**independent of loop bandwidth**. Mux/edge-replacement mismatch multiplies this by
$\sqrt{r_{\mathrm{mux}}}$ and adds a deterministic spur (see §7).

### 3.3 Injection-locked PLL residual (discrete pulling, soft)

Sampling once per injection event (rate $f_{\mathrm{ref}}$, variance $N\sigma_T^2$ accrued
between events), injection pulls (does **not** reset) with per-event fraction
$a_{\mathrm{inj}}$. This is a first-order AR(1) process with pole $1-a_{\mathrm{inj}}$. Its
steady-state VCO-jitter variance:

$$ \sigma_{\mathrm{PLL,VCO,inj}}^2 \approx
   \frac{N\,\sigma_T^2}{\,a_{\mathrm{inj}}(2-a_{\mathrm{inj}})\,}
   \quad\Longleftrightarrow\quad
   f_{L}\approx \frac{a_{\mathrm{inj}}}{2\pi}\,f_{\mathrm{ref}}
   \quad(\text{AR-pole bandwidth at event rate}). $$

So $a_{\mathrm{inj}}=2\pi f_L/f_{\mathrm{ref}}$ ties the discrete per-pulse strength to the
physical lock range $f_L$ (Eq. 7). Thus **stronger injection ⇒ larger $a_{\mathrm{inj}}$ ⇒
wider $f_L$ ⇒ smaller VCO jitter**, approaching MDLL ($a_{\mathrm{inj}}\to1$, $\sigma\to
\sigma_T\sqrt N$) but never an ideal reset. This is the precise sense in which *"injection
pulling ≠ ideal reset."* The headline $K_{\mathrm{inj}}$ below uses the **continuous** master
formula with $f_{c}=f_L$; the AR model agrees in $\sqrt{f_0/f_L}$ scaling (O(1) constant
differs, as continuous-HP vs discrete-AR always do).

---

## 4. Injection lock range (paper Eqs. 6–7)

Fundamental (full-rate) injection, Adler/Razavi form:

$$ \omega_L = \frac{\omega_0}{2Q}\,
   \frac{I_{\mathrm{inj}}/I_{\mathrm{osc}}}{\sqrt{1-(I_{\mathrm{inj}}/I_{\mathrm{osc}})^2}}. \tag{6} $$

Subharmonic injection once every $N$ cycles ⇒ effective injection current $I_{\mathrm{inj}}/N$:

$$ \omega_L = \frac{\omega_0}{2Q}\,
   \frac{I_{\mathrm{inj}}/(N I_{\mathrm{osc}})}{\sqrt{1-(I_{\mathrm{inj}}/(N I_{\mathrm{osc}}))^2}}. \tag{7} $$

**Lock range shrinks as $N$ grows** (key limit on high-$N$ designs). Measured lock range is
3–5× smaller than (7) (substrate pulling, internal noise, temp drift). Paper calibration:
Q≈10; chip-A 20-GHz VCO lock range ≈25 MHz, 5-GHz VCO ≈60 MHz.

Lock condition (Adler): $|\Delta\omega| < \omega_L$.

---

## 5. Noise-shaping model (paper Eqs. 5, §II-A) — output phase noise

Within the lock range the output follows the **injection-source** profile scaled by $N$ in
phase, i.e. raised by $20\log_{10}N$ dB; **both VCO noise and PFD/CP/divider noise are
suppressed** there (paper: "noise from PFD and CP also gets suppressed by injection
locking"). Three regions (paper Fig. 4), with the good regime $f_{\mathrm{BW}}\le f_L$:

$$ S_{\phi,\mathrm{out}}(f)\approx
\begin{cases}
S_{\phi,\mathrm{inj}}(f)+20\log_{10}N & f<f_{\mathrm{BW}} \;\;\text{(Region I, flat suppressed floor)}\\[4pt]
\text{log-linear ramp from floor up to }S_{\phi,\mathrm{VCO}} & f_{\mathrm{BW}}<f<f_{L}\;\;\text{(Region II)}\\[4pt]
S_{\phi,\mathrm{VCO}}(f) & f>f_{L}\;\;\text{(Region III, free-running)}
\end{cases}\tag{5}$$

Footnote-4 physics: a phase-noise component at offset $f_m$ is a phase wander at rate $f_m$;
for $f_m>f_L$ injection has no time to correct it ⇒ VCO noise re-emerges above $f_L$.
**Effective VCO-noise corner is $\max(f_{\mathrm{BW}},f_L)=f_L$** in a good design — this is
why injection beats raising the loop BW: it widens the VCO-suppression corner **without**
admitting more PFD/CP noise and **without** the $f_{\mathrm{BW}}<f_{\mathrm{ref}}/20$ stability
limit. Bad regime $f_L<f_{\mathrm{BW}}$ (Fig. 3(d)): degenerates to an ordinary PLL.

---

## 6. Adler / injection-pulling phase model (Page-8 derivation + simulator)

Continuous phase of VCO relative to the injected (sub)harmonic:

$$ \frac{d\theta}{dt} = \Delta\omega - \omega_L\sin\theta + n_\phi(t). \tag{A1} $$

Lock requires a fixed point $\sin\theta_0=\Delta\omega/\omega_L$, i.e. $|\Delta\omega|<\omega_L$.
Small-signal about $\theta_0$:

$$ \frac{d\tilde\theta}{dt}\approx -\omega_L\cos\theta_0\,\tilde\theta + n_\phi(t)
   \;\Rightarrow\; \text{restoring corner }\omega_{\mathrm{inj}}=\omega_L\cos\theta_0. \tag{A2} $$

So injection acts as an **extra restoring force** on VCO phase. The VCO-noise transfer is a
high-pass:

$$ H_{\mathrm{VCO,inj}}(s)\approx \frac{s}{s+\omega_{\mathrm{inj}}},\qquad
   \omega_{\mathrm{inj}}=\omega_L\cos\theta_0 . \tag{A3} $$

$\omega_{\mathrm{inj}}$ is **not** the loop BW: it is set by injection strength, pulse shape,
tank $Q$, phase alignment $\theta_0$, and the subharmonic ratio (via Eq. 7).

**Max tolerable static phase error (paper Eq. 8):** the tank shifts resonance to absorb a
finite reference/injection phase offset; the largest sustainable offset is

$$ |\phi_{\max}| = \tan^{-1}\!\Big(\frac{I_{\mathrm{inj}}/N}{I_{\mathrm{osc}}}\Big)\;\text{-class bound}
   \;\;\Big(\text{paper: }\approx\pm105^\circ\text{ tolerable region}\Big). \tag{8} $$

If the required $\phi$ exceeds $\phi_{\max}$ (fully destructive, $\phi=180^\circ$) ⇒
**pseudo-locking**.

**Discrete equivalent (simulator).** Sampling Eq. (A1) once per injection (every $N$ cycles)
gives the timing recursion used for the random-walk sims:

$$ x_{k+1}=x_k+\eta_k-\alpha_{\mathrm{inj}}\sin\!\Big(\frac{2\pi x_k}{T_{\mathrm{vco}}}\Big),
   \qquad \eta_k\sim\mathcal N(0,N\sigma_T^2). \tag{A4} $$

Linearized ($x\ll T_{\mathrm{vco}}$): $x_{k+1}=(1-\alpha_{\mathrm{inj}}')x_k+\eta_k$ with
$\alpha_{\mathrm{inj}}'=2\pi\alpha_{\mathrm{inj}}/T_{\mathrm{vco}}$, recovering §3.3.

---

## 7. Combined PLL + injection model & residual transfer

Output phase decomposes into three uncorrelated sources:

$$ \boxed{\;\phi_{\mathrm{out}} = H_{\mathrm{res,injPLL}}(s)\,\phi_{\mathrm{VCO}}
   + H_{\mathrm{ref,inj}}(s)\,\phi_{\mathrm{inj}}
   + H_{\mathrm{in}}(s)\,\phi_{\mathrm{in}}\;} $$

with
$$ H_{\mathrm{res,injPLL}}(s)\approx H_{\mathrm{PLL,VCO}}(s)\,H_{\mathrm{VCO,inj}}(s)
   =\frac{1}{1+L(s)}\cdot\frac{s}{s+\omega_{\mathrm{inj}}}
   \xrightarrow{\;\omega_{\mathrm{inj}}\gg\omega_{\mathrm{BW}}\;}\frac{s}{s+\omega_{\mathrm{inj}}},$$
$$ H_{\mathrm{ref,inj}}(s)\approx N\cdot\frac{\omega_{\mathrm{inj}}}{s+\omega_{\mathrm{inj}}}
   \quad(\text{injection-source noise, }\times N\text{, low-pass}),$$
$$ H_{\mathrm{in}}(s)\approx N\cdot\frac{L(s)}{1+L(s)}
   \quad(\text{PFD/CP/divider/ref noise, low-pass; also suppressed inside }f_L).$$

The two corrections are **cascaded/multiplicative in the VCO path** (the dominant pole wins:
$\max(\omega_{\mathrm{BW}},\omega_{\mathrm{inj}})$), not additive. Output VCO-jitter variance:

$$ \sigma_{\mathrm{PLL,VCO,inj}}^2=\frac{1}{(2\pi f_{\mathrm{out}})^2}
   \int_0^\infty |H_{\mathrm{res,injPLL}}(f)|^2 S_{\phi,\mathrm{VCO}}(f)\,df
   \;\Rightarrow\; \sigma_{\mathrm{PLL,VCO,inj}}=K_{\mathrm{inj}}\,\sigma_{\mathrm{VCO,c2c}}, $$

$$ K_{\mathrm{inj}}=\frac{1}{\sqrt{16\pi}}\sqrt{\frac{f_0}{f_L}}
   =\frac{1}{\sqrt{16\pi}}\sqrt{\frac{f_0}{\tfrac12\alpha_{\mathrm{inj}}(2-\alpha_{\mathrm{inj}})f_{\mathrm{ref}}}}. $$

$K_{\mathrm{inj}}$ depends on: PLL bandwidth, injection lock range $f_L$, injection strength
$\alpha_{\mathrm{inj}}$, injection update rate $f_{\mathrm{ref}}$, subharmonic ratio $N$
(through Eq. 7 and the floor), pulse width, phase error $\theta_0$ (through
$\omega_{\mathrm{inj}}=\omega_L\cos\theta_0$), injection-source jitter $\sigma_{\mathrm{inj}}$
(through the floor), PVT offset $\Delta\omega$, and the pseudo-locking condition.
**Unlike $K_{\mathrm{conv}}$ it is NOT a pure geometric constant** — it is floored from below
by injection-source noise and destroyed by $|\Delta\omega|>\omega_L$.

---

## 8. Spurs & deterministic jitter (paper §II-E, V)

- **Reference / injection spur** at $f_{\mathrm{ref}}$ offset: paper −46 dBc (chip A, 1-GHz
  offset), −55 dBc (chip B, 2.5-GHz offset). Out-of-band ⇒ negligible for integrated jitter
  in single-frequency wireline, but real for spur-limited specs.
- **Pseudo-locking tones** spaced $1/T_{\mathrm{cyc}}$ (paper Eq. 9): time for the loop cap to charge/
  discharge across the lock-range control-voltage swing $\Delta V_{\mathrm{ctrl}}=2f_L/K_{\mathrm{VCO}}$:
  $$ T_{\mathrm{cyc}}\approx \frac{2\,C_p\,\Delta V_{\mathrm{ctrl}}}{I_{\mathrm{eff}}}
     = \frac{4\,C_p\,f_L}{K_{\mathrm{VCO}}\,I_{\mathrm{eff}}}, $$
  measured ≈1.8 MHz spacing ($T_{\mathrm{cyc}}\approx0.55\,\mu$s), $I_{\mathrm{eff}}\approx$ 20–40% of peak.
  (This $\Delta V$ form is what `spurModel()` implements and what Pages 8 &amp; 12 render.)
- **Deterministic jitter** from pulse-width / timing skew / amplitude mismatch and (in MDLL)
  edge-replacement mismatch. Inject on **rising edges only** to avoid duty-cycle-distortion DJ
  (paper §III-B). Finite pulse width (≈half VCO period, 25 ps for 20 GHz) and timing skew set
  $\theta_0\ne0$, reducing $\omega_{\mathrm{inj}}=\omega_L\cos\theta_0$.
- **Injection-path noise does enter the output**: inside $f_L$ the floor is
  $S_{\phi,\mathrm{inj}}+20\log_{10}N$, so the injection/reference source must be clean — it
  becomes the noise floor.

---

## 9. Fixed-bandwidth comparison table (Page 9) — VCO noise only, same $f_{\mathrm{BW}}$

Ratios relative to conventional, using §3 defaults ($A_{ff}{=}3$, $\beta_{fpec}{=}4$,
`f_L = 25 MHz` (Eq. 7), `firfn f_L = f_REF/4`, MDLL `f_ref` with the example below). Numbers below assume the **example
operating point** `f_0=20 GHz, f_ref=1 GHz (N=20), f_BW=2 MHz, σ_c2c=`(arbitrary unit 1).
$K_{\mathrm{conv}}=\frac{1}{\sqrt{16\pi}}\sqrt{f_0/f_{\mathrm{BW}}}=0.141\sqrt{20\mathrm e9/2\mathrm e6}=14.1$.

| Architecture | VCO noise transfer (corner) | $K_{\mathrm{arch}}=\sigma_{\mathrm{PLL,VCO}}/\sigma_{\mathrm{VCO,c2c}}$ | rel. to conv | Main VCO-noise suppression mechanism | Main penalty |
|---|---|---|---|---|---|
| Conventional | HP, corner $f_{\mathrm{BW}}$ | $0.141\sqrt{f_0/f_{\mathrm{BW}}}$ ≈ **14.1** | 1.00 | loop feedback up to $f_{\mathrm{BW}}$ | VCO noise dominates at high $f_0$; BW capped by stability & input noise |
| SSPLL | HP, corner $f_{\mathrm{BW}}$ (same) | ≈ **14.1** | 1.00 | none on VCO at fixed BW — only lowers input-referred PD/CP noise | sampling/aliasing spur; needs pulser; no VCO-transfer change at fixed BW |
| AFPLL | HP, corner $(1{+}A_{ff})f_{\mathrm{BW}}$ | $0.141\sqrt{f_0/(4f_{\mathrm{BW}})}$ ≈ **7.1** | 0.50 | feedforward cancels/extends VCO suppression corner | matching of feedforward path; added analog complexity |
| Fast Phase-Error Corr. | HP, corner $(1{+}\beta)f_{\mathrm{BW}}$ | $0.141\sqrt{f_0/(5f_{\mathrm{BW}})}$ ≈ **6.3** | 0.45 | fast/switched correction transiently widens BW | correction transient; switched-filter artifact/glitch |
| MDLL | reset every $N$ cyc, corner $\approx f_{\mathrm{ref}}$ | $\tfrac12\sqrt{N\,r_{\mathrm{mux}}}$ ≈ **2.24** (N=20) | 0.16 | truncates accumulated random walk every reset | mux mismatch, edge-replacement spur, reset-timing DJ |
| **Injection-Locked PLL** | HP, corner $\approx f_L$ (set by injection, $\gg f_{\mathrm{BW}}$) | $0.141\sqrt{f_0/f_L}$ ≈ **3.99** ($f_L{=}25$ MHz) | 0.28 | **injection pulling / subharmonic locking directly suppresses VCO phase trajectory up to $f_L$** | **lock range, PVT sensitivity, pseudo-locking, injection spur, injection-source noise** |
| **FIR Fractional-N PLL** | HP, corner $\approx f_{\mathrm{REF}}/4$ (FIR removes ΔΣ BW cap) | $0.141\sqrt{f_0/(f_{\mathrm{REF}}/4)}$ ≈ **1.26** | 0.09 | **FIR-filters the fractional-N ΔΣ noise so the loop BW reaches the widest of all** | FIR delay-line power, XOR nonmonotonicity/folding, fractional spurs, resistor spread |

(injpll number uses $f_L=25$ MHz, the paper's measured chip-A 20-GHz lock range; note $f_L\propto1/N$
from Eq. 7, so single-step high-$N$ shrinks it — the paper cascades to keep per-stage $N$ small.)
**firfn caveat:** $K=1.26$ rides on the canonical $f_{\mathrm{REF}}=1$ GHz ⇒ $f_{\mathrm{REF}}/4=250$ MHz,
an unrealistically wide BW; at the paper's native 2.4-GHz / 22.6-MHz point $f_{\mathrm{REF}}/4=5.7$ MHz and
$K\approx2.9$. Ranking (best→worst VCO suppression at fixed BW, canonical point):
**FIR-FracN ≲ MDLL ≲ InjPLL ≪ FPEC ≲ AFPLL ≪ SSPLL ≈ Conventional.**

---

## 10. Optimum-bandwidth comparison (Page 10) — with input noise

Total output jitter (uncorrelated sum):
$$ \sigma_{\mathrm{total}}^2 = \sigma_{\mathrm{PLL,VCO}}^2(f_{\mathrm{BW}})
   + \sigma_{\mathrm{in}}^2(f_{\mathrm{BW}}) + \sigma_{\mathrm{floor}}^2 . $$
VCO term **decreases** with $f_{\mathrm{BW}}$ ($\propto f_{\mathrm{BW}}^{-1/2}$), input term
**increases** ($\sigma_{\mathrm{in}}\propto\sqrt{f_{\mathrm{BW}}}$, low-pass admits more
PFD/CP/ref/divider noise). Minimizing:

$$ f_{\mathrm{BW,opt}}\ \text{at}\ \frac{d\sigma_{\mathrm{total}}^2}{df_{\mathrm{BW}}}=0
   \;\Rightarrow\; \sigma_{\mathrm{total,min}}=F_{\mathrm{arch}}
   (\sigma_{\mathrm{VCO,c2c}},\sigma_{\mathrm{in}},f_{\mathrm{out}},f_{\mathrm{ref}},N). $$

Generic conventional form (geometric-mean type): with
$\sigma_{\mathrm{VCO}}^2=A/f_{\mathrm{BW}}$, $\sigma_{\mathrm{in}}^2=B f_{\mathrm{BW}}$,
$f_{\mathrm{BW,opt}}=\sqrt{A/B}$ and $\sigma_{\mathrm{total,min}}=\sqrt{2}\,(AB)^{1/4}
\propto (\sigma_{\mathrm{VCO,c2c}}\,\sigma_{\mathrm{in}})^{1/2}$.

| Architecture | What it changes | $F_{\mathrm{arch}}$ form | direct VCO-sensitivity reduction? |
|---|---|---|---|
| Conventional | baseline | $\sqrt2(AB)^{1/4}\sim(\sigma_{\mathrm{VCO}}\sigma_{\mathrm{in}})^{1/2}$ | no |
| SSPLL | $\sigma_{\mathrm{in}}\!\to\!\sigma_{\mathrm{in}}/G_{ss}$ ⇒ higher $f_{\mathrm{BW,opt}}$ | $\sqrt2(AB/G_{ss})^{1/4}$ | **no** — lowers input noise, lets BW rise |
| AFPLL | $A\!\to\!A/(1{+}A_{ff})$ (and/or $\sigma_{\mathrm{in}}$) | $\sqrt2(AB/(1{+}A_{ff}))^{1/4}$ | partial — extends VCO corner |
| FPEC | $A\!\to\!A/(1{+}\beta)$ | $\sqrt2(AB/(1{+}\beta))^{1/4}$ | partial |
| MDLL | VCO term fixed $\approx\frac{\sqrt N}{2}\sigma_{c2c}$, BW only tracks freq | $\sqrt{(\tfrac{\sqrt N}{2}\sigma_{c2c})^2+\sigma_{\mathrm{ref}}^2+\sigma_{\mathrm{mux}}^2}$ | **yes** (reset), but $\sqrt N$ floor + DJ |
| **InjPLL** | VCO corner $\to f_L$ (injection), input suppressed inside $f_L$ | $F_{\mathrm{injPLL}}(\sigma_{c2c},\sigma_{\mathrm{in}},\sigma_{\mathrm{inj}},f_{\mathrm{out}},f_{\mathrm{ref}},N,\omega_{\mathrm{inj}},\Delta\omega)$ | **yes** — directly, up to $f_L$ |
| **firfn** | VCO corner $\to f_{\mathrm{REF}}/4$ (FIR removes ΔΣ BW cap), $B\!\to\!B/G_{\mathrm{FIR}}$ | $\sqrt{A/f_{\mathrm{BW}}+(B/G_{\mathrm{FIR}})f_{\mathrm{BW}}+(\sigma_{\Delta\Sigma}10^{-\mathrm{Rej}/20})^2}$ | **yes** — enables the widest BW |

**InjPLL special point:** $f_{\mathrm{BW,opt}}\ne$ optimum injection strength. Two knobs:
$f_{\mathrm{BW,opt}}$ (frequency tracking / LF phase correction) **and** $\omega_{\mathrm{inj,opt}}$
or $\alpha_{\mathrm{inj,opt}}$ (VCO phase-noise suppression). Cannot collapse to $K\sigma_{c2c}$:
floored by $N\sigma_{\mathrm{inj}}$, the injection spur, and PVT offset $\Delta\omega$ (pseudo-lock).

$$ \boxed{\;\sigma_{\mathrm{total,min,injPLL}} = F_{\mathrm{injPLL}}
   (\sigma_{\mathrm{VCO,c2c}},\sigma_{\mathrm{in}},\sigma_{\mathrm{inj}},
    f_{\mathrm{out}},f_{\mathrm{ref}},N,\omega_{\mathrm{inj}},\Delta\omega)\;}$$
$$ \approx \sqrt{\;\underbrace{K_{\mathrm{inj}}^2\sigma_{\mathrm{VCO,c2c}}^2}_{\text{residual VCO}}
   +\underbrace{N^2\sigma_{\mathrm{inj}}^2}_{\text{injection-source floor}}
   +\underbrace{\sigma_{\mathrm{in}}^2\!\big|_{f_L\text{-suppressed}}}_{\text{input residual}}
   +\underbrace{\sigma_{\mathrm{spur}}^2}_{\text{inj/pseudo-lock spur}}\;},\quad
   \text{valid only if } |\Delta\omega|<\omega_L. $$

---

## 11. The seven final-answer cards (Page 9/10/12) — required for every architecture

For each arch answer: (1) $K_{\mathrm{arch}}$ at fixed BW; (2) $F_{\mathrm{arch}}$ form at optimum
BW; (3) direct VCO-sensitivity reduction vs only input-noise reduction; (4) main penalty;
(5) best scenario. Canonical answers:

- **Conventional** — $K=0.141\sqrt{f_0/f_{\mathrm{BW}}}$; $F=\sqrt2(AB)^{1/4}$; neither (baseline);
  penalty: VCO dominates at high $f_0$; best: low $f_0$ / moderate $N$, no special noise source dominates.
- **SSPLL** — $K=0.141\sqrt{f_0/f_{\mathrm{BW}}}$ (same as conv at fixed BW); $F=\sqrt2(AB/G_{ss})^{1/4}$;
  **input-side reduction only** (lets BW rise); penalty: sampling/aliasing/reference spur; best: **PD/CP-noise-dominant**, ring-VCO PLL, moderate $N$.
- **AFPLL** — $K=0.141\sqrt{f_0/((1{+}A_{ff})f_{\mathrm{BW}})}$; $F=\sqrt2(AB/(1{+}A_{ff}))^{1/4}$;
  partial direct + input; penalty: feedforward matching; best: **reference/PD-noise-dominant**, push BW without instability.
- **FPEC / switched-loop-filter** — $K=0.141\sqrt{f_0/((1{+}\beta)f_{\mathrm{BW}})}$;
  $F=\sqrt2(AB/(1{+}\beta))^{1/4}$; partial direct; penalty: correction transient / switch artifact;
  best: **fast settling + low jitter**, fractional-N spur via fast correction.
- **MDLL** — $K=\frac12\sqrt N$; $F=\sqrt{(\frac{\sqrt N}{2}\sigma_{c2c})^2+\sigma_{\mathrm{ref}}^2+\sigma_{\mathrm{mux}}^2}$;
  **direct VCO reduction (reset)**; penalty: mux mismatch / edge-replacement spur / reset DJ; best: **ring-VCO clock
  multiplication, low–moderate $N$, clean periodic edge available**.
- **InjPLL** — $K_{\mathrm{inj}}=0.141\sqrt{f_0/f_L}$ (with $f_L=\frac12\alpha_{\mathrm{inj}}(2-\alpha_{\mathrm{inj}})f_{\mathrm{ref}}$);
  $F=F_{\mathrm{injPLL}}(\dots,\sigma_{\mathrm{inj}},\omega_{\mathrm{inj}},\Delta\omega)$ (cannot reduce to $K\sigma_{c2c}$);
  **direct VCO reduction (injection pulling)**; penalty: lock range, PVT, pseudo-locking, injection spur, injection-source noise;
  best: **VCO-noise-dominant high-frequency (LC) clock with a clean subrate reference to inject, small/known $\Delta\omega$, CDR**.
- **FIR Fractional-N (firfn)** — $K=0.141\sqrt{f_0/(f_{\mathrm{REF}}/4)}\approx1.26$ at canonical (≈2.9 at the paper's
  native 2.4-GHz/22.6-MHz point — $K$ rides on $f_{\mathrm{REF}}$);
  $F=\sqrt{A/f_{\mathrm{BW}}+(B/G_{\mathrm{FIR}})f_{\mathrm{BW}}+(\sigma_{\Delta\Sigma}10^{-\mathrm{Rej}/20})^2}$, min near $f_{\mathrm{BW}}\approx f_{\mathrm{REF}}/7$;
  **direct VCO reduction by enabling the widest BW** (FIR removes the ΔΣ cap); penalty: FIR delay-line power, XOR
  nonmonotonicity/folding, fractional spurs, resistor spread; best: **fractional-N RF synthesis with a ring VCO,
  ΔΣ-noise (not reference) limited; clean all-digital, matching-tolerant fix**.

---

## 12. pll-core.js public API (the contract every page's chart script calls)

```
PLL.kArch(arch, p)            -> K (σ_PLL,VCO/σ_c2c) for arch using p
PLL.phaseNoise(arch, p)       -> {f:[Hz], L:[dBc/Hz]}  output PN profile (log-spaced f)
PLL.jitterRatioTable(p)       -> [{arch, K, rel}]  for all 6 (Page 9)
PLL.lockRange(p)              -> ω_L (rad/s) from Eq.7;  PLL.fL(p) -> f_L (Hz)
PLL.adlerSim(p)               -> {t:[], theta:[], state:'locked'|'unlocked'|'pseudo'}
PLL.rwInjectionSim(p)         -> {t:[], series:{none,conv,inj,pllInj,mdll}, rms:{...}}
PLL.jitterVsStrength(p)       -> {alpha:[], sigma:[], ratio:[]}
PLL.optimumBW(arch, p)        -> {fBWopt, sigmaTotalMin, sigmaVco, sigmaIn}
PLL.spurModel(p)              -> {refSpur_dBc, pseudoToneSpacing_Hz, djic_ps}
PLL.defaults                  -> baseline parameter object
```
Parameter object `p` keys: `f0, fref, N, fBW, sigmaC2C, sigmaIn, sigmaInj, Q,
IinjOverIosc, alphaInj, dFreq (Δf), Aff, betaFpec, rMux, pulseW, thetaSkew, injEnable`.

Page chart scripts must **only** read from this API + the numbers in this spec — never hardcode
divergent equations.
