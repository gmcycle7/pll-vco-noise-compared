# Seven PLL Architectures — VCO-Noise Suppression Compared

An interactive 14-page study comparing seven PLL architectures by how hard each suppresses VCO phase
noise, reduced to one comparable number per architecture
($K_{\mathrm{arch}}=\sigma_{\mathrm{PLL,VCO}}/\sigma_{\mathrm{VCO,c2c}}$), then re-opened with input
noise and optimum-bandwidth selection.

## The seven architectures
1. Conventional PLL
2. SSPLL / Sub-Sampling PLL
3. AFPLL / Analog Feedforward PLL
4. Fast Phase-Error Correction PLL / Switched-Loop-Filter PLL
5. MDLL / Multiplying Delay-Locked Loop
6. **Injection-Locked PLL / Subharmonically Injection-Locked PLL** — grounded in
   Jri Lee & Huaide Wang, "Study of Subharmonically Injection-Locked PLLs," *IEEE JSSC* 44(5):1539–1553,
   May 2009. ([PDF](https://cc.ee.ntu.edu.tw/~jrilee/publications/Subharmonic_PLL_J.pdf))
7. **FIR-Filtered Fractional-N PLL** — grounded in Long Kong & Behzad Razavi, "A 2.4-GHz RF Fractional-N
   Synthesizer With BW = 0.25 f_REF," *IEEE JSSC* 53(6):1707–1718, June 2018.
   ([PDF](https://www.seas.ucla.edu/brweb/papers/Journals/LK_BR_18.pdf)) A 35-tap digital FIR kills the
   ΔΣ quantization noise without narrowing the loop, enabling BW≈f_REF/4 to suppress ring-VCO noise.

Architecture 6 is treated as injection locking **and** a PLL loop running simultaneously — not an MDLL,
not an SSPLL, not a bare injection-locked oscillator. Architecture 7 belongs to the "enable a wide loop
bandwidth" family (with SSPLL/AFPLL/FPEC) but reaches the widest bandwidth, by defeating the
fractional-N ΔΣ noise specifically.

## Run it
Open `index.html` in a browser. **No build step and no internet needed** — KaTeX (with fonts) and
Plotly are vendored under `vendor/`. For a clean local serve: `python3 -m http.server` then visit
`http://localhost:8000`.

## Themes
The sidebar has a **☀/☾ light/dark toggle** (remembered in `localStorage`, reload-based). Dark is the
default; the light theme uses a higher-contrast architecture palette so the Plotly charts stay readable
(`charts.js` reads the CSS theme variables live; `PLL.COLORS` resolves dark/light from `<html data-theme>`).
A separate `@media print` stylesheet renders text/tables/formulas black-on-white (charts hidden).

## Languages
Every page exists in **English** and **Traditional Chinese** (`*.zh.html`). The sidebar has an
**EN | 中文** toggle; sidebar, pager, and in-page TOC localize automatically from `data-lang`. Math and
chart axis labels stay in English by design; prose, tables, callouts, captions, and the simulator UI
are translated. The simulation engine (`js/pll-core.js`) is shared and identical for both languages.

## Pages
| # | File | Topic |
|---|------|-------|
| – | `index.html` | Overview + the master formula |
| 1 | `01-jitter-definitions.html` | Period / c2c / long-term jitter |
| 2 | `02-c2c-to-phase-noise.html` | Random-walk model → 1/f² spectrum |
| 3 | `03-conventional-pll.html` | The master VCO-jitter formula (the spine) |
| 4 | `04-sspll.html` | Sub-sampling PLL (Gao 2009) |
| 5 | `05-afpll.html` | Analog feedforward PLL |
| 6 | `06-fpec.html` | Fast phase-error correction / switched-loop filter |
| 7 | `07-mdll.html` | Multiplying DLL (hard reset) |
| 8 | `08-injection-locked.html` | **Injection-locked PLL deep dive (Lee 2009)** |
| 9 | `09-fir-fractional-n.html` | **FIR fractional-N PLL deep dive (Kong & Razavi 2018)** |
| 10 | `10-fixed-bandwidth.html` | Fixed-BW comparison of all seven + "seven at a glance" matrix |
| 11 | `11-optimum-bandwidth.html` | Optimum-BW with input noise |
| 12 | `12-simulator.html` | Interactive simulator (all seven; injection + FIR panels; URL-shareable) |
| 13 | `13-appendix.html` | Formula sheet, final-answer cards, live engine source |
| 14 | `14-references.html` | References & further reading |

Every page also exists as `*.zh.html` (Traditional Chinese). The seven-way ranking by VCO-suppression at
fixed bandwidth: **FIR-FracN (K≈1.3*) ≲ MDLL (2.2) ≲ InjPLL (4.0) ≪ FPEC (6.3) ≲ AFPLL (7.1) ≪ SSPLL ≈ Conventional (14.1)**.
*FIR K rides on f_REF; ≈2.9 at the paper's native 2.4-GHz/22.6-MHz point. A print stylesheet, per-control
tooltips, and URL-state sharing round out the simulator.

## Files
- `css/site.css` — styling
- `js/pll-core.js` — **the model + simulation engine** (every equation; all charts call it)
- `js/charts.js` — shared dark Plotly theme
- `js/nav.js` — sidebar + pager injector
- `js/katex-setup.js` — math auto-render
- `SPEC.md` — canonical source of truth (notation, equations, K-table, comparison tables)
- `CONTRACT.md` — page build contract
- `reference/` — extracted text of the Lee & Wang 2009 paper

## Verify the headline numbers
```bash
node -e "const P=require('./js/pll-core.js');
P.jitterRatioTable({}).forEach(r=>console.log(r.arch,'K='+r.K.toFixed(2)));"
# conv 14.10 · sspll 14.10 · afpll 7.05 · fpec 6.31 · mdll 2.24 · injpll 3.99 · firfn 1.26
```

## Test / validate the whole site (no browser, no deps)
```bash
node test/validate.js
```
Checks that the JS parses, every page's inline scripts run against the real engine with finite chart
data, all internal links resolve, and the display-math delimiters are balanced. Exits non-zero on
failure (suitable for CI / a pre-commit hook). Last run: **30 pages, 72 charts, all checks passed.**

## Key result
At fixed bandwidth, VCO-noise suppression ranks
**MDLL ≲ InjPLL ≪ FPEC ≲ AFPLL ≪ SSPLL ≈ Conventional**. The injection-locked PLL and MDLL win because
they decouple the VCO-noise corner from the loop bandwidth — injection by soft pulling up to the lock
range $f_L$, MDLL by hard reset every $N$ cycles. The engine is calibrated to the paper's measured
lock range (≈25 MHz) and pseudo-lock tone spacing (≈1.8 MHz).
