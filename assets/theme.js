// Runs before the page is drawn, so that a dark page never flashes white.
(function () {
  var t = null;
  try { t = localStorage.getItem("book-theme"); } catch (e) {}
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  document.documentElement.classList.add("js");
})();
