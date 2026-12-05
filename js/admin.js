const adminElements = {
  loginForm: document.querySelector("#admin-login-form"),
  loginFeedback: document.querySelector("#admin-login-feedback"),
  feedback: document.querySelector("#admin-feedback"),
  formFeedback: document.querySelector("#admin-form-feedback"),
  productForm: document.querySelector("#admin-product-form"),
  editor: document.querySelector("#admin-editor"),
  editorTitle: document.querySelector("#admin-editor-title"),
  productRows: document.querySelector("#admin-product-rows"),
  tableCount: document.querySelector("#admin-table-count"),
  emptyProducts: document.querySelector("#admin-empty-products"),
  imageInput: document.querySelector("#admin-image-input"),
  imagePreview: document.querySelector("#admin-image-preview"),
  imagePreviewWrap: document.querySelector("#admin-image-preview-wrap"),
  imagePreviewLabel: document.querySelector("#admin-image-preview-label"),
};

let adminProducts = [];
let productsLoaded = false;
let editingProductId = null;
let selectedPreviewUrl = "";
let feedbackTimeout;

const escapeAdminHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const adminPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

function setFeedback(element, message, type = "error") {
  if (!element) return;
  window.clearTimeout(feedbackTimeout);
  element.textContent = message;
  element.classList.toggle("success", type === "success");
  element.classList.remove("hidden");
  if (element === adminElements.feedback) {
    feedbackTimeout = window.setTimeout(
      () => element.classList.add("hidden"),
      5000,
    );
  }
}

function clearFeedback(element) {
  if (!element) return;
  element.textContent = "";
  element.classList.remove("success");
  element.classList.add("hidden");
}

function setAuthenticated(username) {
  document.body.classList.add("admin-authenticated");
  document.querySelector(".admin-user-label").lastChild.textContent = ` ${username}`;
}

function setSidebarOpen(isOpen) {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  document.body.classList.toggle("admin-nav-open", isOpen);
  document.querySelector("#admin-menu-toggle").setAttribute("aria-expanded", String(isOpen));
  document.querySelector("#admin-sidebar-backdrop").classList.toggle(
    "hidden",
    !isOpen || !mobile,
  );
}

function renderAdminStats() {
  document.querySelector("#admin-total-count").textContent = String(adminProducts.length);
  document.querySelector("#admin-active-count").textContent = String(
    adminProducts.filter((product) => product.status === "active").length,
  );
  document.querySelector("#admin-soldout-count").textContent = String(
    adminProducts.filter((product) => product.status === "habis").length,
  );
}

function renderProductRows() {
  adminElements.tableCount.textContent = `${adminProducts.length} menu terdaftar`;
  adminElements.emptyProducts.classList.toggle("hidden", adminProducts.length > 0);
  adminElements.productRows.innerHTML = adminProducts
    .map(
      (product) => `
        <tr>
          <td><div class="admin-product-cell">
            <img src="${escapeAdminHTML(product.image)}" alt="" loading="lazy" />
            <div><strong>${escapeAdminHTML(product.name)}</strong><small>${escapeAdminHTML(product.description || "Tanpa deskripsi")}</small></div>
          </div></td>
          <td>${escapeAdminHTML(product.category)}</td>
          <td>${adminPrice(product.price)}</td>
          <td><span class="admin-status${product.status === "habis" ? " sold-out" : ""}">${product.status === "habis" ? "Habis" : "Tersedia"}</span></td>
          <td><div class="admin-row-actions">
            <button class="admin-row-button" type="button" data-edit-product="${Number(product.id)}">Ubah</button>
            <button class="admin-row-button delete" type="button" data-delete-product="${Number(product.id)}">Hapus</button>
          </div></td>
        </tr>
      `,
    )
    .join("");
}

function renderCategoryOptions() {
  const categories = [...new Set(adminProducts.map((product) => product.category))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "id"));
  document.querySelector("#admin-category-options").innerHTML = categories
    .map((category) => `<option value="${escapeAdminHTML(category)}"></option>`)
    .join("");
}

function renderAdminProducts() {
  renderProductRows();
  renderAdminStats();
  renderCategoryOptions();
}

async function loadProducts() {
  if (productsLoaded) {
    renderAdminProducts();
    return;
  }

  adminElements.tableCount.textContent = "Memuat menu...";
  try {
    const response = await fetch("./menu.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`menu.json mengembalikan status ${response.status}`);
    }
    const menu = await response.json();
    if (!Array.isArray(menu)) {
      throw new Error("Format menu.json tidak valid.");
    }
    adminProducts = menu.map((product) => ({
      ...product,
      id: Number(product.id),
      description: product.description || "",
      label: product.label || "",
      status: product.status === "habis" ? "habis" : "active",
    }));
    productsLoaded = true;
    renderAdminProducts();
  } catch (error) {
    console.error("Katalog purwarupa admin gagal dimuat:", error);
    adminElements.tableCount.textContent = "Menu tidak dapat dimuat";
    setFeedback(
      adminElements.feedback,
      "Data menu belum dapat dibaca. Buka situs melalui Live Server dan pastikan menu.json tersedia.",
    );
  }
}

function publishProducts() {
  window.dispatchEvent(
    new CustomEvent("menu:updated", { detail: { products: adminProducts } }),
  );
}

function revokeSelectedPreview() {
  if (!selectedPreviewUrl) return;
  URL.revokeObjectURL(selectedPreviewUrl);
  selectedPreviewUrl = "";
}

function showImagePreview(src, label) {
  adminElements.imagePreview.src = src;
  adminElements.imagePreviewLabel.textContent = label;
  adminElements.imagePreviewWrap.classList.remove("hidden");
}

function resetProductEditor() {
  adminElements.productForm.reset();
  editingProductId = null;
  revokeSelectedPreview();
  adminElements.editorTitle.textContent = "Tambah menu";
  document.querySelector("#admin-save-product").textContent = "Simpan menu";
  adminElements.imageInput.required = true;
  adminElements.imagePreviewWrap.classList.add("hidden");
  adminElements.imagePreview.removeAttribute("src");
  clearFeedback(adminElements.formFeedback);
  adminElements.editor.classList.add("hidden");
}

function openProductEditor(product = null) {
  resetProductEditor();
  clearFeedback(adminElements.feedback);
  adminElements.editor.classList.remove("hidden");
  if (!product) {
    adminElements.editor.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  editingProductId = Number(product.id);
  adminElements.editorTitle.textContent = "Ubah menu";
  document.querySelector("#admin-save-product").textContent = "Simpan perubahan";
  adminElements.imageInput.required = false;
  for (const [name, value] of Object.entries({
    name: product.name,
    category: product.category,
    price: product.price,
    status: product.status,
    description: product.description || "",
    label: product.label || "",
  })) {
    adminElements.productForm.elements.namedItem(name).value = value;
  }
  showImagePreview(product.image, "Gambar saat ini");
  adminElements.editor.scrollIntoView({ behavior: "smooth", block: "start" });
}

function submitProduct(event) {
  event.preventDefault();
  clearFeedback(adminElements.formFeedback);
  if (!productsLoaded) {
    setFeedback(adminElements.formFeedback, "Data menu belum siap. Coba buka kembali halaman Kelola Menu.");
    return;
  }

  const formData = new FormData(adminElements.productForm);
  const name = formData.get("name").trim();
  const category = formData.get("category").trim();
  const description = formData.get("description").trim();
  const label = formData.get("label").trim();
  const price = Number(formData.get("price"));
  const status = formData.get("status");
  const existing = adminProducts.find(
    (product) => Number(product.id) === editingProductId,
  );
  const image = selectedPreviewUrl || existing?.image || "";

  if (!name || !category || !Number.isSafeInteger(price) || price <= 0 || !image) {
    setFeedback(adminElements.formFeedback, "Lengkapi nama, kategori, harga, dan gambar menu dengan benar.");
    return;
  }

  const product = {
    id: existing?.id ?? Math.max(0, ...adminProducts.map((item) => Number(item.id))) + 1,
    name,
    category,
    price,
    description,
    label,
    status,
    image,
  };

  if (existing) {
    if (existing.image !== image && existing.image.startsWith("blob:")) {
      URL.revokeObjectURL(existing.image);
    }
    Object.assign(existing, product);
  } else {
    adminProducts.push(product);
  }

  selectedPreviewUrl = "";
  resetProductEditor();
  renderAdminProducts();
  publishProducts();
  setFeedback(
    adminElements.feedback,
    existing ? "Perubahan menu diperbarui untuk simulasi ini." : "Menu ditambahkan untuk simulasi ini.",
    "success",
  );
}

function deleteProduct(id) {
  const productIndex = adminProducts.findIndex(
    (product) => Number(product.id) === id,
  );
  if (productIndex < 0) return;
  const product = adminProducts[productIndex];
  if (!window.confirm(`Hapus menu "${product.name}" dari simulasi?`)) return;

  if (product.image.startsWith("blob:")) URL.revokeObjectURL(product.image);
  adminProducts.splice(productIndex, 1);
  renderAdminProducts();
  publishProducts();
  setFeedback(adminElements.feedback, "Menu dihapus untuk simulasi ini.", "success");
}

function switchAdminTab(tab) {
  const isProducts = tab === "products";
  document.querySelector("#admin-overview").classList.toggle("hidden", isProducts);
  document.querySelector("#admin-products").classList.toggle("hidden", !isProducts);
  document.querySelector("#admin-page-title").textContent = isProducts
    ? "Kelola menu"
    : "Ringkasan";
  document.querySelectorAll(".admin-navigation [data-admin-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.adminTab === tab);
  });
  setSidebarOpen(false);
  if (isProducts) loadProducts();
}

function logout() {
  document.body.classList.remove("admin-authenticated");
  setSidebarOpen(false);
  clearFeedback(adminElements.loginFeedback);
  window.showPage("home");
}

adminElements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFeedback(adminElements.loginFeedback);
  const formData = new FormData(adminElements.loginForm);
  const username = formData.get("username").trim();
  const submitButton = adminElements.loginForm.querySelector('button[type="submit"]');

  submitButton.disabled = true;
  submitButton.textContent = "Membuka purwarupa...";
  await loadProducts();
  setAuthenticated(username);
  adminElements.loginForm.reset();
  window.showPage("admin-dashboard");
  switchAdminTab("overview");
  submitButton.disabled = false;
  submitButton.textContent = "Masuk ke panel";
});

adminElements.productForm.addEventListener("submit", submitProduct);
adminElements.imageInput.addEventListener("change", () => {
  const file = adminElements.imageInput.files[0];
  if (!file) return;
  clearFeedback(adminElements.formFeedback);
  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
  if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    adminElements.imageInput.value = "";
    setFeedback(adminElements.formFeedback, "Pilih gambar PNG, JPG, atau WEBP maksimal 5 MB.");
    return;
  }
  revokeSelectedPreview();
  selectedPreviewUrl = URL.createObjectURL(file);
  showImagePreview(selectedPreviewUrl, file.name);
});

document.addEventListener("click", (event) => {
  const tabButton = event.target.closest("[data-admin-tab]");
  if (tabButton) {
    switchAdminTab(tabButton.dataset.adminTab);
    return;
  }
  if (event.target.closest("#admin-add-product")) {
    openProductEditor();
    return;
  }
  if (event.target.closest("#admin-editor-close, #admin-cancel-edit")) {
    resetProductEditor();
    return;
  }

  const editButton = event.target.closest("[data-edit-product]");
  if (editButton) {
    const product = adminProducts.find(
      (item) => Number(item.id) === Number(editButton.dataset.editProduct),
    );
    if (product) openProductEditor(product);
    return;
  }

  const deleteButton = event.target.closest("[data-delete-product]");
  if (deleteButton) {
    deleteProduct(Number(deleteButton.dataset.deleteProduct));
    return;
  }
  if (event.target.closest("[data-admin-logout]")) logout();
});

document.querySelector("#admin-menu-toggle").addEventListener("click", () => {
  setSidebarOpen(!document.body.classList.contains("admin-nav-open"));
});
document.querySelector("#admin-sidebar-close").addEventListener("click", () => {
  setSidebarOpen(false);
});
document.querySelector("#admin-sidebar-backdrop").addEventListener("click", () => {
  setSidebarOpen(false);
});
window.addEventListener("resize", () => {
  if (window.matchMedia("(min-width: 761px)").matches) {
    document.querySelector("#admin-sidebar-backdrop").classList.add("hidden");
  } else if (document.body.classList.contains("admin-nav-open")) {
    document.querySelector("#admin-sidebar-backdrop").classList.remove("hidden");
  }
});
