const login = document.querySelector("#login");
const logout = document.querySelector("#logout");
const manager = document.querySelector("#manager");
const status = document.querySelector("#status");
const products = document.querySelector("#products");
const productForm = document.querySelector("#product-form");
const preview = document.querySelector("#product-preview");
const appearance = document.querySelector("#appearance");
const slots = [
  ["company-logo", "集团 Logo"],
  ["culture-logo", "立白文化君 Logo"],
  ["festival-logo", "文化节 Logo"],
  ["shop-logo", "Li物铺字标"],
  ["hero-image", "页首主图"]
];
const defaultImages = {
  "company-logo": "assets/company-logo-kv.webp",
  "culture-logo": "assets/festival-logo-kv.webp",
  "festival-logo": "assets/festival-lockup-v1127.webp",
  "shop-logo": "assets/shop-wordmark.svg"
};
let state;
let selectedId = null;
let pending = false;

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function showLogin() {
  login.hidden = false;
  logout.hidden = true;
  manager.hidden = true;
  login.elements.password.focus();
}

function selectProduct(product) {
  selectedId = product?.id ?? null;
  productForm.reset();
  productForm.elements.name.value = product?.name ?? "";
  productForm.elements.description.value = product?.description ?? "";
  productForm.elements.exchange.value = product?.exchange ?? "";
  productForm.elements.image.required = !product;
  productForm.elements.visible.checked = product?.visible ?? true;
  document.querySelector("#editor-title").textContent = product ? "修改周边" : "新增周边";
  if (product) preview.src = product.image;
  else preview.removeAttribute("src");
  preview.hidden = !product;
  renderProducts();
}

function renderProducts() {
  products.replaceChildren(...state.products.map(product => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    const label = document.createElement("span");
    const image = document.createElement("img");
    const visibility = document.createElement("small");
    button.type = "button";
    button.className = "product-select";
    button.setAttribute("aria-pressed", String(selectedId === product.id));
    image.src = product.image;
    image.alt = "";
    label.textContent = product.name;
    visibility.textContent = product.visible ? "展示中" : "已下架";
    button.append(image, label, visibility);
    button.addEventListener("click", () => {
      if (!pending) selectProduct(product);
    });
    row.append(button);
    return row;
  }));
}

function updateAppearance() {
  for (const [slot] of slots) {
    const form = appearance.querySelector(`[data-slot="${slot}"]`);
    const image = form.querySelector("img");
    const source = state.appearance[slot];
    const fallback = defaultImages[slot];
    if (source || fallback) image.src = source || fallback;
    else image.removeAttribute("src");
    image.hidden = !source && !fallback;
    form.querySelector(".field-help").textContent = source ? "正在使用上传的图片" : (fallback ? "正在使用默认素材" : "当前未单独添加图片");
    form.querySelector(".restore").disabled = !source;
  }
}

async function encodeImage(file) {
  if (!file) return undefined;
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error("图片大小须在 5 MB 以内");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("无法读取这张图片，请换一张");
  bitmap.close();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(new Error("读取图片失败，请重新选择"));
    reader.readAsDataURL(file);
  });
}

async function run(action, controls = []) {
  if (pending) return;
  pending = true;
  for (const control of controls) control.disabled = true;
  showStatus("");
  try {
    await action();
  } catch (error) {
    if (error.status === 401) showLogin();
    showStatus(error.message === "Failed to fetch" ? "无法连接 Li物铺服务" : error.message, true);
  } finally {
    for (const control of controls) control.disabled = false;
    if (!manager.hidden) updateAppearance();
    pending = false;
  }
}

function showManager() {
  login.hidden = true;
  logout.hidden = false;
  manager.hidden = false;
  selectProduct(null);
  updateAppearance();
}

for (const [slot, label] of slots) {
  const form = document.querySelector("#appearance-template").content.firstElementChild.cloneNode(true);
  form.dataset.slot = slot;
  form.querySelector("label").textContent = label;
  form.querySelector("label").htmlFor = slot;
  form.elements.image.id = slot;
  const restore = form.querySelector(".restore");
  async function save(reset) {
    const image = reset ? undefined : await encodeImage(form.elements.image.files[0]);
    state = await request("/api/appearance", { version: state.version, slot, reset, image });
    form.reset();
    showStatus(reset ? `已提交恢复默认${label}` : `已提交更新${label}`);
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(() => save(false), [...form.querySelectorAll("button")]);
  });
  restore.addEventListener("click", () => run(() => save(true), [...form.querySelectorAll("button")]));
  appearance.append(form);
}

login.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    await request("/api/login", { password: login.elements.password.value });
    login.reset();
    state = await request("/api/manage");
    showManager();
  }, [login.querySelector("button")]);
});

logout.addEventListener("click", () => run(async () => {
  await request("/api/logout", {});
  showLogin();
}, [logout]));

document.querySelector("#new-product").addEventListener("click", () => {
  if (pending) return;
  selectProduct(null);
  productForm.elements.name.focus();
});

productForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const originalId = selectedId;
    const fields = productForm.elements;
    const input = {
      version: state.version,
      id: originalId,
      name: fields.name.value,
      description: fields.description.value,
      exchange: fields.exchange.value,
      visible: fields.visible.checked,
      image: await encodeImage(fields.image.files[0])
    };
    state = await request("/api/product", input);
    const saved = originalId ? state.products.find(product => product.id === originalId) : state.products.at(-1);
    selectProduct(saved);
    showStatus(saved.visible ? "已提交，GitHub Pages 发布后生效" : "已提交下架，GitHub Pages 发布后生效");
  }, [productForm.querySelector("button")]);
});

run(async () => {
  try {
    state = await request("/api/manage");
    showManager();
  } catch (error) {
    if (error.status !== 401) throw error;
    showLogin();
  }
});
