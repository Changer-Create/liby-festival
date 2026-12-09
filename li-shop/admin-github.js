"use strict";

const githubRepository = "/repos/Changer-Create/liby-festival";
const publishingBranch = "gh-pages";
let githubToken = "";

function apiError(message, status) {
  return Object.assign(new Error(message), { status });
}

async function github(path, method = "GET", body) {
  if (!githubToken) throw apiError("请先登录 GitHub", 401);
  const response = await fetch("https://api.github.com" + path, {
    method,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + githubToken,
      "Content-Type": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (response.status === 401) {
    githubToken = "";
    throw apiError("GitHub 令牌无效或已过期", 401);
  }
  if (response.status === 403 || response.status === 404) {
    throw apiError("GitHub 拒绝访问，请检查仓库授权和 Contents 读写权限", response.status);
  }
  if (!response.ok) throw apiError("GitHub 提交失败，请重新登录并确认最新内容后再试", response.status);
  return response.json();
}

async function readFile(path, revision) {
  const entry = await github(githubRepository + "/contents/li-shop/" + path + "?ref=" + revision);
  return new TextDecoder().decode(Uint8Array.from(atob(entry.content), char => char.charCodeAt(0)));
}

async function currentState() {
  const ref = await github(githubRepository + "/git/ref/heads/" + publishingBranch);
  const version = ref.object.sha;
  return { ...JSON.parse(await readFile("catalogue.json", version)), version };
}

function element(doc, tag, className, content) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function renderCatalogue(source, catalogue) {
  const doc = new DOMParser().parseFromString(source, "text/html");
  const previous = doc.querySelector(".showcase-grid, .showcase-empty");
  const visible = catalogue.products.filter(product => product.visible);
  const grid = visible.length
    ? element(doc, "ul", "showcase-grid")
    : element(doc, "p", "showcase-empty", "橱窗暂未展出周边。");
  for (const product of visible) {
    const card = element(doc, "li", "item");
    const link = element(doc, "a", "item-image-link");
    link.setAttribute("href", product.image);
    link.setAttribute("aria-label", "放大查看" + product.name);
    const image = element(doc, "img");
    image.setAttribute("src", product.image);
    image.alt = product.alt || product.name;
    link.append(image);
    const copy = element(doc, "div", "item-copy");
    const exchange = element(doc, "p", "item-exchange");
    exchange.append(element(doc, "strong", "", "兑换途径"), element(doc, "span", "", product.exchange || "待公布"));
    copy.append(element(doc, "h3", "", product.name), element(doc, "p", "item-description", product.description), exchange);
    card.append(link, copy);
    grid.append(card);
  }
  previous.replaceWith(grid);
  for (const [slot, alt] of [
    ["company-logo", "立白科技集团"], ["culture-logo", "立白文化君"],
    ["festival-logo", "立白科技集团第一届文化节 · 麒麟争锋，五Li全开"], ["shop-logo", "Li物铺"], ["hero-image", ""]
  ]) {
    const existing = [...doc.querySelectorAll("." + slot)];
    const imagePath = catalogue.appearance[slot] || defaultImages[slot];
    if (!imagePath) {
      existing.forEach(image => image.remove());
      continue;
    }
    if (!existing.length) {
      const image = element(doc, "img", slot);
      doc.querySelector(".shop-banner").append(image);
      existing.push(image);
    }
    for (const image of existing) {
      image.removeAttribute("width");
      image.removeAttribute("height");
      image.setAttribute("src", imagePath);
      image.alt = alt;
    }
  }
  return "<!doctype html>\n" + doc.documentElement.outerHTML + "\n";
}

function entry(path, fields) {
  return { path: "li-shop/" + path, mode: "100644", type: "blob", ...fields };
}

async function publishChange(route, input) {
  const { version, ...catalogue } = await currentState();
  if (input.version !== version) throw new Error("线上版本已更新。请重新登录刷新后再保存，避免覆盖他人的编辑。");
  const files = [];
  let imagePath;
  if (input.image) {
    const imageTypes = [["iVBOR", "png"], ["/9j/", "jpg"], ["UklGR", "webp"]];
    const format = imageTypes.find(([prefix]) => input.image.startsWith(prefix))?.[1];
    if (!format) throw new Error("请选择 PNG、JPEG 或 WebP 图片");
    const blob = await github(githubRepository + "/git/blobs", "POST", { content: input.image, encoding: "base64" });
    imagePath = "assets/uploads/" + blob.sha + "." + format;
    files.push(entry(imagePath, { sha: blob.sha }));
  }
  if (route === "/api/product") {
    const previous = catalogue.products.find(product => product.id === input.id);
    if (input.id && !previous) throw new Error("该周边已不存在");
    if (!previous && !imagePath) throw new Error("请先上传周边展示图");
    const product = {
      id: previous?.id || crypto.randomUUID(),
      name: input.name.trim(),
      description: input.description.trim(),
      exchange: input.exchange.trim(),
      visible: input.visible,
      image: imagePath || previous.image,
      alt: input.name.trim()
    };
    if (!product.name || !product.description) throw new Error("请填写周边名称和介绍");
    if (previous) Object.assign(previous, product);
    else catalogue.products.push(product);
  } else {
    if (!slots.some(([slot]) => slot === input.slot)) throw new Error("未知素材位置");
    if (input.reset) delete catalogue.appearance[input.slot];
    else if (imagePath) catalogue.appearance[input.slot] = imagePath;
    else throw new Error("请先选择图片");
  }

  const source = await readFile("index.html", version);
  const parent = await github(githubRepository + "/git/commits/" + version);
  files.push(entry("catalogue.json", { content: JSON.stringify(catalogue, null, 2) + "\n" }));
  files.push(entry("index.html", { content: renderCatalogue(source, catalogue) }));
  const tree = await github(githubRepository + "/git/trees", "POST", { base_tree: parent.tree.sha, tree: files });
  const commit = await github(githubRepository + "/git/commits", "POST", {
    message: route === "/api/product" ? "更新 Li物铺周边" : "更新 Li物铺页面素材",
    tree: tree.sha,
    parents: [version]
  });
  await github(githubRepository + "/git/refs/heads/" + publishingBranch, "PATCH", { sha: commit.sha, force: false });
  return { ...catalogue, version: commit.sha };
}

async function request(route, input) {
  if (route === "/api/login") {
    githubToken = input.password.trim();
    try {
      await github("/user");
      const repo = await github(githubRepository);
      if (!repo.permissions?.push) throw new Error("此 GitHub 账号没有目标仓库的写入权限");
    } catch (error) {
      githubToken = "";
      throw error;
    }
    return {};
  }
  if (route === "/api/logout") {
    githubToken = "";
    return {};
  }
  if (route === "/api/manage") return currentState();
  if (route === "/api/product" || route === "/api/appearance") return publishChange(route, input);
  throw new Error("未知操作");
}
