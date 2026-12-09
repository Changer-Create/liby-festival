const grid = document.querySelector(".showcase-grid");
const dialog = document.querySelector(".preview-dialog");

if (grid && typeof dialog?.showModal === "function") {
  const previewImage = dialog.querySelector(".preview-image");
  const previewName = dialog.querySelector("#preview-name");
  const previewDescription = dialog.querySelector(".preview-description");
  const previewExchange = dialog.querySelector(".preview-exchange");

  grid.addEventListener("click", event => {
    const link = event.target.closest(".item-image-link");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = link.closest(".item");
    previewImage.src = link.href;
    previewImage.alt = link.querySelector("img").alt;
    previewName.textContent = card.querySelector("h3").textContent;
    previewDescription.textContent = card.querySelector(".item-description").textContent;
    previewExchange.textContent = card.querySelector(".item-exchange span").textContent;
    dialog.showModal();
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    previewImage.removeAttribute("src");
  });
}
