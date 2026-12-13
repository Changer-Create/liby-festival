const grid = document.querySelector(".showcase-grid");
const dialog = document.querySelector(".preview-dialog");

if (grid && typeof dialog?.showModal === "function") {
  const previewImage = dialog.querySelector(".preview-image");
  const previewName = dialog.querySelector("#preview-name");
  const previewDescription = dialog.querySelector(".preview-description");
  const previewExchange = dialog.querySelector(".preview-exchange");
  const jacket = grid.querySelector('a[href$="/festival-jacket-pastel.jpg"]');
  let previewPicker;
  if (jacket) {
    const photo = jacket.querySelector("img");
    const photos = [
      { label: "单品", src: jacket.href, alt: photo.alt },
      { label: "上身效果", src: new URL("festival-jacket-models.jpg", jacket.href).href, alt: "最新秋冬款文化衫双人试穿" }
    ];
    const picker = document.createElement("div");
    picker.className = "photo-picker";
    for (const option of photos) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option.label;
      picker.append(button);
    }
    jacket.after(picker);
    previewPicker = picker.cloneNode(true);
    previewName.after(previewPicker);
    function selectPhoto(index) {
      const { src, alt } = photos[index];
      jacket.href = photo.src = src;
      photo.alt = alt;
      jacket.setAttribute("aria-label", "放大查看" + alt);
      if (dialog.open) {
        previewImage.src = src;
        previewImage.alt = alt;
      }
      for (const group of [picker, previewPicker]) {
        Array.from(group.children).forEach((button, i) => {
          button.setAttribute("aria-pressed", String(i === index));
        });
      }
    }
    for (const group of [picker, previewPicker]) {
      Array.from(group.children).forEach((button, i) => {
        button.addEventListener("click", () => selectPhoto(i));
      });
    }
    selectPhoto(0);
  }

  grid.addEventListener("click", event => {
    const link = event.target.closest(".item-image-link");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = link.closest(".item");
    if (previewPicker) previewPicker.hidden = link !== jacket;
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
