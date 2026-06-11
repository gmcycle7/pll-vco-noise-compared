/* charts.js — shared Plotly theme + helpers so every page's plots match.
   Colors are read LIVE from the page's CSS variables, so the plots follow the
   active light/dark theme (set on <html data-theme>). Requires Plotly + pll-core.js. */
var PLLCharts = (function () {
  function cv(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }
  function ink()  { return cv("--ink", "#e6edf3"); }
  function dim()  { return cv("--ink-dim", "#9fb0c0"); }
  function line() { return cv("--line", "#2a3744"); }
  function legendBg() { return cv("--legend-bg", "rgba(22,28,36,.7)"); }
  function annBg() { return cv("--ann-bg", "rgba(15,20,25,.7)"); }

  function baseLayout(o) {
    o = o || {};
    var L = {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: "Inter, system-ui, sans-serif", color: ink(), size: 12 },
      margin: { l: 64, r: 18, t: 34, b: 52 },
      title: o.title ? { text: o.title, font: { size: 14, color: ink() } } : undefined,
      showlegend: o.showlegend !== false,
      legend: { bgcolor: legendBg(), bordercolor: line(), borderwidth: 1,
                font: { size: 11, color: ink() }, orientation: o.legendH ? "h" : "v",
                x: o.legendH ? 0 : 1, y: o.legendH ? 1.12 : 1 },
      xaxis: axis(o.x), yaxis: axis(o.y),
      hovermode: "closest"
    };
    if (o.shapes) L.shapes = o.shapes;
    if (o.annotations) L.annotations = o.annotations;
    return L;
  }
  function axis(a) {
    a = a || {};
    return {
      title: a.title ? { text: a.title, font: { size: 12.5, color: dim() } } : undefined,
      type: a.type || "linear", gridcolor: line(), zerolinecolor: line(),
      linecolor: line(), tickfont: { color: dim(), size: 11 },
      range: a.range, dtick: a.dtick, tickformat: a.tickformat,
      exponentformat: a.type === "log" ? "power" : undefined, autorange: a.range ? undefined : true
    };
  }
  var CONFIG = { responsive: true, displayModeBar: false };

  function plot(div, traces, o) {
    if (!window.Plotly) return;
    Plotly.newPlot(div, traces, baseLayout(o), CONFIG);
  }
  function vline(x, color, dash) {
    return { type: "line", x0: x, x1: x, yref: "paper", y0: 0, y1: 1,
             line: { color: color || "#5c6b7a", width: 1.2, dash: dash || "dot" } };
  }
  function ann(x, y, text, color) {
    return { x: x, y: y, xref: "x", yref: "paper", text: text, showarrow: false,
             font: { color: color || dim(), size: 11 }, bgcolor: annBg() };
  }
  var api = { baseLayout: baseLayout, axis: axis, plot: plot, vline: vline, ann: ann, CONFIG: CONFIG };
  // live, theme-aware accessors (pages read PLLCharts.INK / .DIM / .LINE / .C)
  Object.defineProperty(api, "INK", { get: ink });
  Object.defineProperty(api, "DIM", { get: dim });
  Object.defineProperty(api, "LINE", { get: line });
  Object.defineProperty(api, "C", { get: function () { return (typeof PLL !== "undefined" && PLL.COLORS) ? PLL.COLORS : {}; } });
  return api;
})();
