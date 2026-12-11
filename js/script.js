const WHATSAPP_ADMIN = "+62 851-9603-2874";

const elements = {
  productGrid: document.querySelector("#product-grid"),
  categoryList: document.querySelector("#category-list"),
  menuSearch: document.querySelector("#menu-search"),
  resultCount: document.querySelector("#menu-result-count"),
  emptyMenu: document.querySelector("#empty-menu"),
  cartToast: document.querySelector("#cart-toast"),
  messageToast: document.querySelector("#message-toast"),
  cartContent: document.querySelector("#cart-content"),
  checkoutSummary: document.querySelector("#checkout-summary"),
  carouselTrack: document.querySelector("#carousel-track"),
};

let menuItems = [];
let selectedCategory = "Semua";
let cart = new Map();
let toastTimeout;

const formatPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const escapeHTML = (value) =>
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

const getCartEntries = () =>
  [...cart.entries()]
    .map(([id, quantity]) => ({
      product: menuItems.find((item) => Number(item.id) === id),
      quantity,
    }))
    .filter((entry) => entry.product);

const getCartCount = () =>
  [...cart.values()].reduce((total, quantity) => total + quantity, 0);

const getCartTotal = () =>
  getCartEntries().reduce(
    (total, { product, quantity }) => total + product.price * quantity,
    0,
  );

function showMessage(message) {
  elements.messageToast.textContent = message;
  elements.messageToast.classList.remove("hidden");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(
    () => elements.messageToast.classList.add("hidden"),
    3200,
  );
}

function showPage(page, addHistory = true) {
  if (
    page === "admin-dashboard" &&
    !document.body.classList.contains("admin-authenticated")
  ) {
    page = "admin-login";
  }
  const target = document.querySelector(`[data-page="${page}"]`);
  if (!target) return;

  document.body.classList.toggle("location-page-active", page === "location");
  document.body.classList.toggle("cart-page-active", page === "cart");
  document.body.classList.toggle("checkout-page-active", page === "checkout");
  document.body.classList.toggle("admin-page-active", page.startsWith("admin-"));
  if (page === "cart") {
    elements.cartToast.classList.add("hidden");
    elements.messageToast.classList.add("hidden");
  }
  document.querySelectorAll(".page-view").forEach((view) => {
    view.classList.toggle("hidden", view !== target);
  });

  if (addHistory) {
    window.history.pushState({ page }, "", `#${page}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (page === "cart") {
    renderCart();
    updateHeaderCart();
  }
  if (page === "checkout") renderCheckoutSummary();
  if (page === "home") window.requestAnimationFrame(updateCarouselControls);
}

window.showPage = showPage;

function renderCategories() {
  const categories = [
    "Semua",
    ...new Set(menuItems.map((item) => item.category).filter(Boolean)),
  ];

  elements.categoryList.innerHTML = categories
    .map(
      (category) => `
        <button
          class="category-chip${category === selectedCategory ? " active" : ""}"
          type="button"
          data-category="${escapeHTML(category)}"
          aria-pressed="${category === selectedCategory}"
        >${escapeHTML(category)}</button>
      `,
    )
    .join("");
}

function updateCarouselControls() {
  const slides = [...document.querySelectorAll(".carousel-slide")];
  const trackWidth = elements.carouselTrack.clientWidth;
  if (!trackWidth || !slides.length) return;

  const activeIndex = Math.min(
    Math.round(elements.carouselTrack.scrollLeft / trackWidth),
    slides.length - 1,
  );
  const dots = [...document.querySelectorAll("[data-carousel-to]")];
  dots.forEach((dot, index) => {
    const isActive = index === activeIndex;
    dot.classList.toggle("active", isActive);
    dot.setAttribute("aria-current", String(isActive));
  });
  document.querySelector("#carousel-status").textContent =
    `Slide ${activeIndex + 1} dari ${dots.length}`;
}

function scrollToCarouselSlide(index) {
  const slideCount = document.querySelectorAll(".carousel-slide").length;
  const targetIndex = Math.min(Math.max(index, 0), slideCount - 1);
  elements.carouselTrack.scrollTo({
    left: targetIndex * elements.carouselTrack.clientWidth,
    behavior: "smooth",
  });
}

function getFilteredProducts() {
  const searchTerm = elements.menuSearch.value.trim().toLocaleLowerCase("id");
  return menuItems.filter((product) => {
    const matchesCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    const matchesSearch = product.name
      .toLocaleLowerCase("id")
      .includes(searchTerm);
    return matchesCategory && matchesSearch;
  });
}

function renderProducts() {
  const products = getFilteredProducts();
  elements.resultCount.textContent = `${products.length} menu`;
  elements.emptyMenu.classList.toggle("hidden", products.length > 0);
  elements.productGrid.classList.toggle("hidden", products.length === 0);

  elements.productGrid.innerHTML = products
    .map(
      (product) => `
        <article class="product-card">
          <div class="product-image-wrap">
            <img
              class="product-image"
              src="${escapeHTML(product.image)}"
              alt="${escapeHTML(product.name)}"
              loading="lazy"
            />
            ${product.status === "habis" ? '<span class="product-status">SEDANG HABIS</span>' : ""}
          </div>
          <div class="product-info">
            <div class="product-category-row">
              <span class="product-category">${escapeHTML(product.category)}</span>
              ${product.label ? `<span class="product-label">${escapeHTML(product.label)}</span>` : ""}
            </div>
            <h3 class="product-title">${escapeHTML(product.name)}</h3>
            <div class="product-bottom">
              <span class="product-price">${formatPrice(product.price)}</span>
              ${
                product.status === "habis"
                  ? '<button class="add-button" type="button" disabled aria-label="Menu sedang habis"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path></svg></button>'
                  : cart.has(Number(product.id))
                    ? `
                      <div class="product-quantity-control" aria-label="Jumlah ${escapeHTML(product.name)}">
                        <button class="product-quantity-button" type="button" data-quantity="${Number(product.id)}" data-change="-1" aria-label="Kurangi jumlah ${escapeHTML(product.name)}">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path></svg>
                        </button>
                        <span>${cart.get(Number(product.id))}</span>
                        <button class="product-quantity-button" type="button" data-quantity="${Number(product.id)}" data-change="1" aria-label="Tambah jumlah ${escapeHTML(product.name)}">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
                        </button>
                      </div>
                    `
                    : `
                      <button class="add-button" type="button" data-add="${Number(product.id)}" aria-label="Tambah ${escapeHTML(product.name)} ke keranjang">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
                      </button>
                    `
              }
            </div>
          </div>
        </article>
      `,
    )
    .join("");
}

function updateHeaderCart() {
  const count = getCartCount();
  const isCartPage = document.body.classList.contains("cart-page-active");
  document.querySelector("#header-cart-count").textContent = String(count);
  elements.cartToast.classList.toggle("hidden", count === 0 || isCartPage);
  document.querySelector("#toast-total").textContent = formatPrice(getCartTotal());
  document.querySelector("#toast-subtitle").textContent =
    `${count} item di keranjang`;
}

function addToCart(id) {
  const product = menuItems.find((item) => Number(item.id) === id);
  if (!product || product.status === "habis") return;

  cart.set(id, (cart.get(id) ?? 0) + 1);
  updateHeaderCart();
  renderProducts();
  document.querySelector("#toast-title").textContent =
    `${product.name} ditambahkan`;
  elements.cartToast.classList.remove("hidden");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(
    () => elements.cartToast.classList.add("hidden"),
    4200,
  );
}

function setQuantity(id, quantity) {
  if (quantity <= 0) cart.delete(id);
  else cart.set(id, quantity);
  updateHeaderCart();
  renderProducts();
  renderCart();
  renderCheckoutSummary();
}

function renderCart() {
  const entries = getCartEntries();
  if (!entries.length) {
    elements.cartContent.innerHTML = `
      <div class="cart-empty">
        <span aria-hidden="true">⌑</span>
        <h2>Keranjangmu masih kosong</h2>
        <p>Yuk, pilih menu yang paling cocok buat menemani harimu.</p>
        <button class="button button-red" type="button" data-go-to="home" data-scroll-menu="true">Lihat menu <span aria-hidden="true">→</span></button>
      </div>
    `;
    return;
  }

  const items = entries
    .map(
      ({ product, quantity }) => `
        <article class="cart-item">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" />
          <div class="cart-item-info">
            <strong>${escapeHTML(product.name)}</strong>
            <small>${formatPrice(product.price)} / item</small>
            <div class="quantity-control" aria-label="Jumlah ${escapeHTML(product.name)}">
              <button type="button" data-quantity="${Number(product.id)}" data-change="-1" aria-label="Kurangi jumlah ${escapeHTML(product.name)}">−</button>
              <span>${quantity}</span>
              <button type="button" data-quantity="${Number(product.id)}" data-change="1" aria-label="Tambah jumlah ${escapeHTML(product.name)}">+</button>
            </div>
          </div>
          <div class="cart-item-end">
            <strong>${formatPrice(product.price * quantity)}</strong>
            <button class="remove-item" type="button" data-remove="${Number(product.id)}" aria-label="Hapus ${escapeHTML(product.name)}" title="Hapus">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 10v6m4-6v6"></path></svg>
            </button>
          </div>
        </article>
      `,
    )
    .join("");

  elements.cartContent.innerHTML = `
    <div class="cart-content">
      <div class="cart-list">${items}</div>
      <div class="cart-summary">
        <div class="summary-row"><span>Jumlah item</span><strong>${getCartCount()} item</strong></div>
        <div class="summary-row total"><span>Total pesanan</span><strong>${formatPrice(getCartTotal())}</strong></div>
        <button class="button button-red" type="button" data-go-to="checkout">Konfirmasi pesanan <span aria-hidden="true">→</span></button>
      </div>
    </div>
  `;
}

function renderCheckoutSummary() {
  const entries = getCartEntries();
  if (!entries.length) {
    elements.checkoutSummary.innerHTML = `
      <h2>Ringkasan pesanan</h2>
      <p class="dialog-description">Keranjangmu masih kosong. Silakan pilih menu terlebih dahulu.</p>
      <button class="button button-red button-full" type="button" data-go-to="home" data-scroll-menu="true">Lihat menu</button>
    `;
    return;
  }

  const itemRows = entries
    .map(
      ({ product, quantity }) => `
        <div class="checkout-summary-item">
          <span>${quantity}× ${escapeHTML(product.name)}</span>
          <strong>${formatPrice(product.price * quantity)}</strong>
        </div>
      `,
    )
    .join("");

  elements.checkoutSummary.innerHTML = `
    <h2>Ringkasan pesanan</h2>
    <div class="checkout-summary-items">${itemRows}</div>
    <div class="summary-row"><span>Total (${getCartCount()} item)</span><strong>${formatPrice(getCartTotal())}</strong></div>
  `;
}

function orderMessage(formData) {
  const messagePrice = (price) => formatPrice(price).replace(/\u00a0/g, " ");
  const lines = [
    "*PESANAN KEDAI TONG DJAJAKARTA*",
    "",
    "Halo Admin, saya ingin memesan:",
    "",
    "*Rincian pesanan*",
    "",
    getCartEntries().map(
      ({ product, quantity }, index) =>
        `${index + 1}. *${product.name}*\n\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0• Jumlah: ${quantity}\n\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0• Harga satuan: ${messagePrice(product.price)}\n\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0• Subtotal: ${messagePrice(product.price * quantity)}`,
    ).join("\n\n"),
    "",
    `*TOTAL PESANAN: ${messagePrice(getCartTotal())}*`,
    "",
    "*Data pemesan*",
    `  • Nama: ${formData.get("customerName").trim()}`,
    `  • No. WhatsApp: ${formData.get("customerPhone").trim()}`,
  ];
  const note = formData.get("customerNote").trim();
  if (note) lines.push("", `• *Catatan:* ${note}`);
  lines.push(
    "",
    "Mohon konfirmasi ketersediaan dan pesanan saya ya.",
    "Terima kasih.",
  );
  return lines.join("\n");
}

function handleCheckout(event) {
  event.preventDefault();
  if (!getCartEntries().length) {
    showMessage("Keranjang masih kosong. Pilih menu terlebih dahulu.");
    showPage("home");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const destination = WHATSAPP_ADMIN.replace(/\D/g, "");
  const baseUrl = destination
    ? `https://wa.me/${destination}`
    : "https://wa.me/";
  window.location.href = `${baseUrl}?text=${encodeURIComponent(orderMessage(formData))}`;
}

function handleDocumentClick(event) {
  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    addToCart(Number(addButton.dataset.add));
    return;
  }

  const categoryButton = event.target.closest("[data-category]");
  if (categoryButton) {
    selectedCategory = categoryButton.dataset.category;
    renderCategories();
    renderProducts();
    return;
  }

  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) {
    const id = Number(quantityButton.dataset.quantity);
    setQuantity(id, (cart.get(id) ?? 0) + Number(quantityButton.dataset.change));
    return;
  }

  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) {
    setQuantity(Number(removeButton.dataset.remove), 0);
    return;
  }

  const goToButton = event.target.closest("[data-go-to]");
  if (goToButton) {
    const page = goToButton.dataset.goTo;
    showPage(page);
    if (goToButton.dataset.scrollMenu) {
      window.setTimeout(
        () => document.querySelector("#menu")?.scrollIntoView({ behavior: "smooth" }),
        0,
      );
    }
    return;
  }

  const scrollButton = event.target.closest("[data-scroll-to]");
  if (scrollButton) {
    event.preventDefault();
    const scrollToSection = () => {
      const section = document.getElementById(scrollButton.dataset.scrollTo);
      if (section) section.scrollIntoView({ behavior: "smooth" });
    };
    if (document.querySelector("#home-view").classList.contains("hidden")) {
      showPage("home");
      window.setTimeout(scrollToSection, 0);
    } else {
      scrollToSection();
    }
  }
}

async function loadMenu() {
  try {
    const response = await fetch("./menu.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`menu.json mengembalikan status ${response.status}`);
    }
    const menu = await response.json();
    if (!Array.isArray(menu)) {
      throw new Error("Format menu.json tidak valid.");
    }
    menuItems = menu.filter(
      (item) =>
        Number.isFinite(Number(item.id)) &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number(item.price) >= 0,
    );
    renderCategories();
    renderProducts();
  } catch (error) {
    console.error("Gagal memuat katalog menu:", error);
    elements.resultCount.textContent = "Menu tidak dapat dimuat";
    elements.emptyMenu.classList.remove("hidden");
    elements.emptyMenu.querySelector("h3").textContent =
      "Katalog belum dapat dimuat";
    elements.emptyMenu.querySelector("p").textContent =
      window.location.protocol === "file:"
        ? "Chrome membatasi pembacaan menu.json saat index.html dibuka langsung. Buka website melalui Live Server atau server lokal."
        : "Periksa koneksi dan jalankan website melalui server lokal agar menu.json dapat dibaca.";
    document.querySelector("#reset-menu-filter").classList.add("hidden");
  }
}

document.addEventListener("click", handleDocumentClick);
document.addEventListener(
  "error",
  (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.fallback) return;
    image.dataset.fallback = "true";
    image.src = "./assets/kedai-logo.png";
  },
  true,
);
document.querySelector("#header-cart-button").addEventListener("click", () => showPage("cart"));
document.querySelector("#open-location").addEventListener("click", () => showPage("location"));
document.querySelector("#admin-button").addEventListener("click", () => {
  showPage(
    document.body.classList.contains("admin-authenticated")
      ? "admin-dashboard"
      : "admin-login",
  );
});
window.addEventListener("menu:updated", (event) => {
  if (!Array.isArray(event.detail?.products)) return;
  menuItems = event.detail.products;
  renderCategories();
  renderProducts();
  updateHeaderCart();
});
elements.carouselTrack.addEventListener("scroll", updateCarouselControls, { passive: true });
document.querySelectorAll("[data-carousel-to]").forEach((dot) => {
  dot.addEventListener("click", () => {
    scrollToCarouselSlide(Number(dot.dataset.carouselTo));
  });
});
window.addEventListener("resize", updateCarouselControls);
document.querySelector("#reset-menu-filter").addEventListener("click", () => {
  selectedCategory = "Semua";
  elements.menuSearch.value = "";
  renderCategories();
  renderProducts();
});
elements.menuSearch.addEventListener("input", renderProducts);
document.querySelector("#checkout-form").addEventListener("submit", handleCheckout);
window.addEventListener("popstate", (event) => {
  showPage(event.state?.page ?? "home", false);
});

function setupGalleryPagination() {
  const grid = document.querySelector("#gallery-grid");
  const prevButton = document.querySelector("#gallery-prev");
  const nextButton = document.querySelector("#gallery-next");
  const indicator = document.querySelector("#gallery-indicator");
  if (!grid || !prevButton || !nextButton || !indicator) return;

  const totalPages = Math.max(1, Math.ceil(grid.children.length / 2));
  let currentPage = 0;

  const renderGalleryPage = () => {
    grid.style.setProperty("--gallery-page", String(currentPage));
    prevButton.disabled = currentPage === 0;
    nextButton.disabled = currentPage >= totalPages - 1;
    indicator.textContent = `${currentPage + 1} / ${totalPages}`;
  };

  prevButton.addEventListener("click", () => {
    if (currentPage > 0) {
      currentPage -= 1;
      renderGalleryPage();
    }
  });

  nextButton.addEventListener("click", () => {
    if (currentPage < totalPages - 1) {
      currentPage += 1;
      renderGalleryPage();
    }
  });

  renderGalleryPage();
}

setupGalleryPagination();
updateCarouselControls();
loadMenu();

if (["#admin-login", "#admin-dashboard"].includes(window.location.hash)) {
  showPage("admin-login", false);
}