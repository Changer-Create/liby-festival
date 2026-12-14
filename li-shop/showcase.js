const grid = document.querySelector(".showcase-grid");
const dialog = document.querySelector(".preview-dialog");

if (grid && typeof dialog?.showModal === "function") {
  const previewImage = dialog.querySelector(".preview-image");
  const previewName = dialog.querySelector("#preview-name");
  const previewDescription = dialog.querySelector(".preview-description");
  const previewExchange = dialog.querySelector(".preview-exchange");
  const jacket = grid.querySelector('a[href$="/festival-jacket.webp"]');
  let previewCarousel;
  let syncCarousel;
  if (jacket) {
    const photo = jacket.querySelector("img");
    const photos = [
      { src: jacket.href, alt: photo.alt },
      { src: new URL("festival-jacket-denim.webp", jacket.href).href, alt: "最新秋冬款文化衫搭配浅蓝色阔腿牛仔裤" }
    ];
    const preload = new Image();
    preload.src = photos[1].src;
    let current = 0;
    let timer;
    syncCarousel = () => {
      clearTimeout(timer);
      if (!dialog.open) timer = setTimeout(() => move(1), 3000);
    };

    function move(direction) {
      current = (current + direction + photos.length) % photos.length;
      const { src, alt } = photos[current];
      jacket.href = photo.src = src;
      photo.alt = alt;
      jacket.setAttribute("aria-label", "放大查看" + alt);
      if (dialog.open && previewCarousel.classList.contains("active")) {
        previewImage.src = src;
        previewImage.alt = alt;
      }
      syncCarousel();
    }

    function addCarousel(element) {
      const frame = document.createElement("div");
      frame.className = "photo-carousel";
      element.before(frame);
      frame.append(element);
      for (const direction of [-1, 1]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = direction < 0 ? "previous" : "next";
        button.setAttribute("aria-label", direction < 0 ? "上一张" : "下一张");
        button.addEventListener("click", () => move(direction));
        frame.append(button);
      }
      return frame;
    }

    addCarousel(jacket).classList.add("active");
    previewCarousel = addCarousel(previewImage);
    syncCarousel();
  }

  grid.addEventListener("click", event => {
    const link = event.target.closest(".item-image-link") ||
      event.target.closest(".item-copy")?.parentElement.querySelector(".photo-carousel a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = link.closest(".item");
    previewCarousel?.classList.toggle("active", link === jacket);
    previewImage.src = link.href;
    previewImage.alt = link.querySelector("img").alt;
    previewName.textContent = card.querySelector("h3").textContent;
    previewDescription.textContent = card.querySelector(".item-description").textContent;
    previewExchange.textContent = card.querySelector(".item-exchange span").textContent;
    dialog.showModal();
    syncCarousel?.();
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    previewImage.removeAttribute("src");
    syncCarousel?.();
  });
}
