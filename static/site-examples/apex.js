(() => {
  const gallery = document.querySelector(".gallery");
  const images = [...gallery.querySelectorAll(".frames img")];
  const controls = gallery.querySelector(".controls");
  let current = 0;
  function step(direction) {
    images[current].setAttribute("aria-hidden", "true");
    current = (current + direction + images.length) % images.length;
    images[current].removeAttribute("aria-hidden");
    controls.querySelector("#caption").textContent = images[current].dataset.caption;
    controls.querySelector("b").textContent = String(current + 1).padStart(2, "0");
  }
  controls.hidden = false;
  controls.querySelectorAll("button").forEach((button, i) => {
    button.addEventListener("click", () => step(i ? 1 : -1));
  });
  gallery.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  let start;
  gallery.addEventListener("pointerdown", e => { if (e.isPrimary) start = e.clientX; });
  gallery.addEventListener("pointercancel", () => { start = undefined; });
  gallery.addEventListener("pointerup", e => {
    if (e.isPrimary && Math.abs(start - e.clientX) > 50) step(e.clientX < start ? 1 : -1);
    start = undefined;
  });
})();
