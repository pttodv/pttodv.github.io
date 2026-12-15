(() => {
  const gallery = document.querySelector(".gallery");
  const images = [...gallery.querySelectorAll(".frames img")];
  const controls = gallery.querySelector(".controls");
  let current = 0;
  function step(direction) {
    images[current].setAttribute("aria-hidden", "true");
    current = (current + direction + images.length) % images.length;
    gallery.dataset.slide = current;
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
  gallery.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.button === 0 && !event.target.closest("a, button")) {
      start = {x: event.clientX, y: event.clientY};
      gallery.setPointerCapture(event.pointerId);
    }
  });
  gallery.addEventListener("pointercancel", () => { start = undefined; });
  gallery.addEventListener("pointerup", event => {
    if (event.isPrimary && start) {
      const deltaX = event.clientX - start.x;
      if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(event.clientY - start.y)) {
        step(deltaX < 0 ? 1 : -1);
      }
    }
    start = undefined;
  });
})();
