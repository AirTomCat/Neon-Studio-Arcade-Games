window.addEventListener("DOMContentLoaded", () => {
  const game = window.StudioArcade.mount(
    "minesweeper",
    document.getElementById("stage"),
    document.getElementById("score"),
    document.getElementById("best"),
    "kjd_v4_frost-flame",
    "#00b4d8"
  );
  document.getElementById("restartBtn").addEventListener("click", () => game.reset());
  const soundBtn = document.getElementById("soundBtn");
  soundBtn.addEventListener("click", () => {
    const on = window.StudioArcade.toggleSound();
    soundBtn.textContent = on ? "SFX: ON" : "SFX: OFF";
    soundBtn.classList.toggle("active", on);
  });
  const crtBtn = document.getElementById("crtBtn");
  const wrap = document.getElementById("stageWrap");
  crtBtn.addEventListener("click", () => {
    wrap.classList.toggle("crt");
    crtBtn.classList.toggle("active");
  });
});
