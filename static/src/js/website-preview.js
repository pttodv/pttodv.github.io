(() => {
  "use strict";

  const dialog = document.querySelector("[data-website-dialog]");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const title = dialog.querySelector("[data-website-preview-title]");
  const image = dialog.querySelector("[data-website-preview-image]");
  const demo = dialog.querySelector("[data-website-preview-demo]");
  let opener;
  dialog.addEventListener("close", () => {
    if (!dialog.open) opener?.focus({preventScroll: true});
  });
  document.querySelectorAll("[data-website-preview]").forEach((preview) => {
    preview.setAttribute("aria-haspopup", "dialog");
    preview.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      title.textContent = preview.dataset.title;
      image.src = preview.href;
      image.alt = preview.querySelector("img").alt;
      demo.href = preview.dataset.demoUrl;
      opener = preview;
      dialog.showModal();
    });
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const {left, right, top, bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });
})();
