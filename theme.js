(function () {
  try {
    var theme = localStorage.getItem("puzzleLabTheme") || "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (error) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
