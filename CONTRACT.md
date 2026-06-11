# Page Build Contract (read with SPEC.md)

Every generated page is ONE standalone `.html` file in the project root. It MUST use the exact
skeleton below — only the `<title>`, `data-page`, the `<!-- CONTENT -->` block, and the single
trailing `<!-- PAGE SCRIPT -->` block vary. Do not change the shared `<head>` links or the shared
script stack. Do not add other CDNs.

## Exact skeleton (copy verbatim, fill the two marked regions)

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PAGE TITLE | Six PLL Architectures</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css" crossorigin="anonymous">
<link rel="stylesheet" href="css/site.css">
</head>
<body data-page="NN">

<!-- CONTENT: h1 + .subtitle + sections. Charts are <div id="..." class="chart"></div> -->

<!-- ===== shared script stack (identical on every page) ===== -->
<script src="https://cdn.plot.ly/plotly-2.27.0.min.js" charset="utf-8"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js" crossorigin="anonymous"></script>
<script src="js/pll-core.js"></script>
<script src="js/charts.js"></script>
<script src="js/nav.js"></script>
<script defer src="js/katex-setup.js"></script>
<!-- PAGE SCRIPT -->
<script>
/* page-specific chart drawing. Runs after nav.js has restructured the body.
   Chart divs keep their ids. Use PLL.* (engine) + PLLCharts.* (theme). */
(function(){
  // draw charts here, e.g. PLLCharts.plot('myChartId', traces, {x:{...},y:{...}});
})();
</script>
</body>
</html>
```

## Hard rules
1. **Math:** write LaTeX with `$...$` (inline) and `$$...$$` (display). Use the EXACT symbols &
   equations from SPEC.md. Never invent alternative notation or numbers. KaTeX auto-renders.
2. **Numbers:** every numeric claim (K values, ratios, dB, fs, MHz) must come from SPEC.md or from
   a `PLL.*` call. The canonical example operating point is `f0=20 GHz, fref=1 GHz, N=20,
   fBW=2 MHz`. Do not contradict SPEC's tables.
3. **Charts:** use Plotly via `PLLCharts.plot(divId, traces, opts)`. Pull data from the engine
   (`PLL.phaseNoise`, `PLL.rwInjectionSim`, `PLL.jitterRatioTable`, `PLL.adlerSim`,
   `PLL.totalJitterCurve`, `PLL.jitterVsStrength`, `PLL.lockRangeVsStrength`, `PLL.optimumBW`,
   `PLL.spurModel`). Never hardcode a divergent curve. Give every chart a `<p class="figcap">`.
4. **Colors:** architecture colors come from `PLL.COLORS` / the `.c-*` chip classes
   (conv #9fb0c0, sspll #f2a65a, afpll #9b8cff, fpec #6fd3ff, mdll #7ee0c0, injpll #ff7eb6).
5. **Tables:** wrap in `<div class="tablewrap"><table>…</table></div>`. Use `<span class="tag good|mid|bad">`
   for verdict chips where helpful.
6. **Callouts:** `<div class="key">`, `<div class="note">`, `<div class="warnbox">`, `<div class="paper">`,
   each with `<span class="callout-t">LABEL</span>`. Use `.paper` for paper-grounded claims.
7. **Structure:** start with `<div class="crumb">…</div>`, one `<h1>`, one `<p class="subtitle">`,
   then `<h2>` sections. Do NOT add a sidebar, footer, or pager — `nav.js` injects them.
8. **Voice:** precise, technical, confident; explain the physics, not just the formula. No marketing.
9. Output ONLY the full HTML file content, nothing else.

## Engine API quick reference (from pll-core.js)
- `PLL.kArch(arch,p)`, `PLL.sigmaVco(arch,p)`, `PLL.jitterRatioTable(p)` → `[{arch,K,rel,sigma}]`
- `PLL.phaseNoise(arch,p)` → `{f:[],L:[],free:[],spurs:[{f,dBc}]}` (Hz, dBc/Hz)
- `PLL.adlerSim({dFreq,pseudoMode,theta0,thetaNoise})` → `{t,theta,state,theta0,wL,slips}`
- `PLL.rwInjectionSim(p)` → `{t,series:{none,conv,inj,pllInj,mdll},rms:{...}}` (ps)
- `PLL.jitterVsStrength(p)` → `{a,sigma,ratio,fL}`;  `PLL.lockRangeVsStrength(p)` → `{r,fL_sub,fL_fund}`
- `PLL.totalJitterCurve(arch,p)` → `{fBW,total,vco,inp,...}`;  `PLL.optimumBW(arch,p)` → `{fBWopt,sigmaTotalMin,sigmaVco,sigmaIn,curve}`
- `PLL.lockRange(p)`→ω_L rad/s; `PLL.fL(p)`→Hz; `PLL.spurModel(p)`→`{refSpur_dBc,pseudoToneSpacing_Hz,Tcyc_s,wInjEff_Hz,theta0_deg,djic_ps,locked}`
- `PLL.ARCHS`, `PLL.LABELS`, `PLL.COLORS`, `PLL.defaults`
- Plotly axis log scale: `opts={x:{type:'log',title:'…'}, y:{title:'…'}}`. Helpers: `PLLCharts.vline(x,color)`, `PLLCharts.ann(x,yPaper,text,color)`.

## data-page ids
00 index · 01 jitter-defs · 02 c2c→PN · 03 conventional · 04 sspll · 05 afpll · 06 fpec ·
07 mdll · 08 injection-locked · 09 fixed-BW · 10 optimum-BW · 11 simulator · 12 appendix
