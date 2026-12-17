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

  document.querySelector(".admin-user-label").lastChild.textContent =
    ` ${username}`;
}

function setSidebarOpen(isOpen) {
  const mobile = window.matchMedia("(max-width: 760px)").matches;

  document.body.classList.toggle("admin-nav-open", isOpen);

  document
    .querySelector("#admin-menu-toggle")
    .setAttribute("aria-expanded", String(isOpen));

  document
    .querySelector("#admin-sidebar-backdrop")
    .classList.toggle("hidden", !isOpen || !mobile);
}

function renderAdminStats() {
  document.querySelector("#admin-total-count").textContent =
    String(adminProducts.length);

  document.querySelector("#admin-active-count").textContent = String(
    adminProducts.filter((product) => product.status === "active").length,
  );

  document.querySelector("#admin-soldout-count").textContent = String(
    adminProducts.filter((product) => product.status === "habis").length,
  );
}

function renderProductRows() {
  adminElements.tableCount.textContent =
    `${adminProducts.length} menu terdaftar`;

  adminElements.emptyProducts.classList.toggle(
    "hidden",
    adminProducts.length > 0,
  );

  adminElements.productRows.innerHTML = adminProducts
    .map(
      (product) => `
        <tr>
          <td>
            <div class="admin-product-cell">
              <img
                src="${escapeAdminHTML(product.image)}"
                alt=""
                loading="lazy"
              />
              <div>
                <strong>${escapeAdminHTML(product.name)}</strong>
              </div>
            </div>
          </td>

          <td>${escapeAdminHTML(product.category)}</td>

          <td>${adminPrice(product.price)}</td>

          <td>
            <span class="admin-status${
              product.status === "habis" ? " sold-out" : ""
            }">
              ${product.status === "habis" ? "Habis" : "Tersedia"}
            </span>
          </td>

          <td>
            <div class="admin-row-actions">
              <button
                class="admin-row-button"
                type="button"
                data-edit-product="${Number(product.id)}"
              >
                Ubah
              </button>

              <button
                class="admin-row-button delete"
                type="button"
                data-delete-product="${Number(product.id)}"
              >
                Hapus
              </button>
            </div>
          </td>
        </tr>
      `,
    )
    .join("");
}

function renderCategoryOptions() {
  const categories = [
    ...new Set(adminProducts.map((product) => product.category)),
  ]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "id"));

  document.querySelector("#admin-category-options").innerHTML =
    categories
      .map(
        (category) =>
          `<option value="${escapeAdminHTML(category)}"></option>`,
      )
      .join("");
}

function renderAdminProducts() {
  renderProductRows();
  renderAdminStats();
  renderCategoryOptions();
}

// Mengambil data menu dari Laravel API
async function loadProducts(forceReload = false) {
  if (productsLoaded && !forceReload) {
    renderAdminProducts();
    return true;
  }

  adminElements.tableCount.textContent = "Memuat menu...";

  try {
    const menu = await window.MenuApi.getMenus();

    adminProducts = menu.map((product) => ({
      ...product,
      id: Number(product.id),
      category_id: Number(product.category_id),
      category: product.category || "",
      description: product.description || "",
      label: product.label || "",
      price: Number(product.price),
      status: product.status === "habis" ? "habis" : "active",
    }));

    productsLoaded = true;

    renderAdminProducts();

    return true;
  } catch (error) {
    console.error("Gagal memuat menu dari Laravel:", error);

    adminElements.tableCount.textContent = "Menu tidak dapat dimuat";

    setFeedback(
      adminElements.feedback,
      error.message || "Data menu gagal dimuat. Periksa server Laravel.",
    );

    return false;
  }
}

// Memperbarui tampilan menu pada halaman utama
function publishProducts() {
  window.dispatchEvent(
    new CustomEvent("menu:updated", {
      detail: {
        products: adminProducts,
      },
    }),
  );
}

// Menghapus URL preview gambar sementara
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

// Mengosongkan form editor
function resetProductEditor() {
  adminElements.productForm.reset();

  editingProductId = null;

  revokeSelectedPreview();

  adminElements.editorTitle.textContent = "Tambah menu";

  document.querySelector("#admin-save-product").textContent =
    "Simpan menu";

  adminElements.imageInput.required = true;

  adminElements.imagePreviewWrap.classList.add("hidden");
  adminElements.imagePreview.removeAttribute("src");

  clearFeedback(adminElements.formFeedback);

  adminElements.editor.classList.add("hidden");
}

// Membuka form tambah atau ubah menu
function openProductEditor(product = null) {
  resetProductEditor();

  clearFeedback(adminElements.feedback);

  adminElements.editor.classList.remove("hidden");

  if (!product) {
    adminElements.editor.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    return;
  }

  editingProductId = Number(product.id);

  adminElements.editorTitle.textContent = "Ubah menu";

  document.querySelector("#admin-save-product").textContent =
    "Simpan perubahan";

  adminElements.imageInput.required = false;

  for (const [name, value] of Object.entries({
    name: product.name,
    category: product.category,
    price: product.price,
    status: product.status,
    label: product.label || "",
  })) {
    adminElements.productForm.elements.namedItem(name).value = value;
  }

  if (product.image) {
    showImagePreview(product.image, "Gambar saat ini");
  }

  adminElements.editor.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// Menambahkan atau memperbarui menu melalui Laravel API
async function submitProduct(event) {
  event.preventDefault();

  clearFeedback(adminElements.formFeedback);

  if (!productsLoaded) {
    setFeedback(
      adminElements.formFeedback,
      "Data menu belum siap. Silakan buka kembali halaman Kelola Menu.",
    );

    return;
  }

  const formData = new FormData(adminElements.productForm);

  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const label = String(formData.get("label") || "").trim();
  const price = Number(formData.get("price"));
  const status = formData.get("status");

  const existing = adminProducts.find(
    (product) => Number(product.id) === editingProductId,
  );

  const imageFile = adminElements.imageInput.files[0];

  // Mencari ID kategori berdasarkan nama kategori
  const selectedCategory = adminProducts.find(
    (product) =>
      product.category.toLowerCase() === category.toLowerCase(),
  );

  if (!name || !category || !Number.isSafeInteger(price) || price <= 0) {
    setFeedback(
      adminElements.formFeedback,
      "Lengkapi nama, kategori, dan harga menu dengan benar.",
    );

    return;
  }

  if (!selectedCategory) {
    setFeedback(
      adminElements.formFeedback,
      "Kategori tidak ditemukan. Gunakan kategori yang sudah tersedia.",
    );

    return;
  }

  if (!existing && !imageFile) {
    setFeedback(
      adminElements.formFeedback,
      "Silakan pilih gambar untuk menu baru.",
    );

    return;
  }

  if (imageFile) {
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (
      !allowedTypes.includes(imageFile.type) ||
      imageFile.size > 5 * 1024 * 1024
    ) {
      setFeedback(
        adminElements.formFeedback,
        "Pilih gambar PNG, JPG, atau WEBP maksimal 5 MB.",
      );

      return;
    }
  }

  // Membuat FormData khusus untuk dikirim ke Laravel
  const apiFormData = new FormData();

  apiFormData.append("category_id", String(selectedCategory.category_id));
  apiFormData.append("name", name);
  apiFormData.append("description", existing?.description || "");
  apiFormData.append("price", String(price));
  apiFormData.append("label", label);
  apiFormData.append("status", status);

  // Gambar hanya dikirim jika pengguna memilih gambar baru
  if (imageFile) {
    apiFormData.append("image", imageFile);
  }

  const saveButton = document.querySelector("#admin-save-product");

  saveButton.disabled = true;
  saveButton.textContent = "Menyimpan...";

  try {
    if (existing) {
      // UPDATE MENU
      await window.MenuApi.updateMenu(
        existing.id,
        apiFormData,
      );
    } else {
      // CREATE MENU
      await window.MenuApi.createMenu(apiFormData);
    }

    // Mengambil ulang data terbaru dari database
    const success = await loadProducts(true);

    if (!success) {
      throw new Error(
        "Data berhasil dikirim, tetapi daftar menu gagal diperbarui.",
      );
    }

    resetProductEditor();

    publishProducts();

    setFeedback(
      adminElements.feedback,
      existing
        ? "Menu berhasil diperbarui dan disimpan ke database."
        : "Menu berhasil ditambahkan dan disimpan ke database.",
      "success",
    );
  } catch (error) {
    console.error("Gagal menyimpan menu:", error);

    setFeedback(
      adminElements.formFeedback,
      error.message || "Menu gagal disimpan. Silakan coba kembali.",
    );
  } finally {
    saveButton.disabled = false;

    saveButton.textContent = editingProductId
      ? "Simpan perubahan"
      : "Simpan menu";
  }
}

// Menghapus menu melalui Laravel API
async function deleteProduct(id) {
  const product = adminProducts.find(
    (item) => Number(item.id) === Number(id),
  );

  if (!product) return;

  const confirmed = window.confirm(
    `Apakah kamu yakin ingin menghapus menu "${product.name}"?`,
  );

  if (!confirmed) return;

  try {
    await window.MenuApi.deleteMenu(id);

    const success = await loadProducts(true);

    if (!success) {
      throw new Error(
        "Menu berhasil dihapus, tetapi daftar menu gagal diperbarui.",
      );
    }

    publishProducts();

    setFeedback(
      adminElements.feedback,
      "Menu berhasil dihapus dari database.",
      "success",
    );
  } catch (error) {
    console.error("Gagal menghapus menu:", error);

    setFeedback(
      adminElements.feedback,
      error.message || "Menu gagal dihapus. Silakan coba kembali.",
    );
  }
}

function switchAdminTab(tab) {
  const isProducts = tab === "products";

  document
    .querySelector("#admin-overview")
    .classList.toggle("hidden", isProducts);

  document
    .querySelector("#admin-products")
    .classList.toggle("hidden", !isProducts);

  document.querySelector("#admin-page-title").textContent = isProducts
    ? "Kelola menu"
    : "Ketersediaan Menu";

  document
    .querySelectorAll(".admin-navigation [data-admin-tab]")
    .forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.adminTab === tab,
      );
    });

  setSidebarOpen(false);

  if (isProducts) {
    loadProducts();
  }
}

function logout() {
  document.body.classList.remove("admin-authenticated");

  setSidebarOpen(false);

  clearFeedback(adminElements.loginFeedback);

  window.showPage("home");
}

// Login panel admin
adminElements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearFeedback(adminElements.loginFeedback);

  const formData = new FormData(adminElements.loginForm);

  const username = String(formData.get("username") || "").trim();

  const submitButton = adminElements.loginForm.querySelector(
    'button[type="submit"]',
  );

  submitButton.disabled = true;
  submitButton.textContent = "Memuat data...";

  const success = await loadProducts(true);

  if (!success) {
    setFeedback(
      adminElements.loginFeedback,
      "Tidak dapat membuka panel admin karena data menu gagal dimuat.",
    );

    submitButton.disabled = false;
    submitButton.textContent = "Masuk ke panel";

    return;
  }

  setAuthenticated(username);

  adminElements.loginForm.reset();

  window.showPage("admin-dashboard");

  switchAdminTab("overview");

  submitButton.disabled = false;
  submitButton.textContent = "Masuk ke panel";
});

// Form tambah dan ubah menu
adminElements.productForm.addEventListener(
  "submit",
  submitProduct,
);

// Preview gambar sebelum dikirim ke Laravel
adminElements.imageInput.addEventListener("change", () => {
  const file = adminElements.imageInput.files[0];

  if (!file) return;

  clearFeedback(adminElements.formFeedback);

  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

  if (
    !allowedTypes.includes(file.type) ||
    file.size > 5 * 1024 * 1024
  ) {
    adminElements.imageInput.value = "";

    setFeedback(
      adminElements.formFeedback,
      "Pilih gambar PNG, JPG, atau WEBP maksimal 5 MB.",
    );

    return;
  }

  revokeSelectedPreview();

  selectedPreviewUrl = URL.createObjectURL(file);

  showImagePreview(selectedPreviewUrl, file.name);
});

// Event tombol pada halaman admin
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

  if (
    event.target.closest("#admin-editor-close, #admin-cancel-edit")
  ) {
    resetProductEditor();
    return;
  }

  const editButton = event.target.closest("[data-edit-product]");

  if (editButton) {
    const product = adminProducts.find(
      (item) =>
        Number(item.id) === Number(editButton.dataset.editProduct),
    );

    if (product) {
      openProductEditor(product);
    }

    return;
  }

  const deleteButton = event.target.closest("[data-delete-product]");

  if (deleteButton) {
    deleteProduct(Number(deleteButton.dataset.deleteProduct));
    return;
  }

  if (event.target.closest("[data-admin-logout]")) {
    logout();
  }
});

// Sidebar admin
document
  .querySelector("#admin-menu-toggle")
  .addEventListener("click", () => {
    setSidebarOpen(
      !document.body.classList.contains("admin-nav-open"),
    );
  });

document
  .querySelector("#admin-sidebar-close")
  .addEventListener("click", () => {
    setSidebarOpen(false);
  });

document
  .querySelector("#admin-sidebar-backdrop")
  .addEventListener("click", () => {
    setSidebarOpen(false);
  });

window.addEventListener("resize", () => {
  if (window.matchMedia("(min-width: 761px)").matches) {
    document
      .querySelector("#admin-sidebar-backdrop")
      .classList.add("hidden");
  } else if (document.body.classList.contains("admin-nav-open")) {
    document
      .querySelector("#admin-sidebar-backdrop")
      .classList.remove("hidden");
  }
});
