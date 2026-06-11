/* katex-setup.js — auto-render $...$ and $$...$$ after the page + KaTeX load. */
function renderMath() {
  if (!window.renderMathInElement) return;
  renderMathInElement(document.body, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false },
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false }
    ],
    throwOnError: false,
    macros: {
      "\\vco": "\\mathrm{VCO}",
      "\\inj": "\\mathrm{inj}",
      "\\BW": "\\mathrm{BW}",
      "\\out": "\\mathrm{out}",
      "\\ref": "\\mathrm{ref}",
      "\\cc": "\\mathrm{c2c}"
    }
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderMath);
} else { renderMath(); }
