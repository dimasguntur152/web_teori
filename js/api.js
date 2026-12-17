
window.MenuApi = Object.freeze({
  baseUrl: "http://127.0.0.1:8000/api/menus",

  async request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
    });

    let payload;

    try {
      payload = await response.json();
    } catch {
      throw new Error("Respons dari Laravel bukan JSON yang valid.");
    }

    if (!response.ok) {
      const errors = payload.errors
        ? Object.values(payload.errors).flat().join("\n")
        : "";

      throw new Error(
        errors || payload.message || `Terjadi kesalahan (${response.status}).`
      );
    }

    return payload;
  },

  async getMenus() {
    const payload = await this.request(this.baseUrl);

    if (!Array.isArray(payload.data)) {
      throw new Error("Format data menu dari Laravel tidak valid.");
    }

    return payload.data.map((product) => ({
      ...product,
      category_id: product.category_id,
      category: product.category?.name || "",
      image: product.image
        ? product.image.startsWith("http")
          ? product.image
          : `http://127.0.0.1:8000/storage/${product.image}`
        : "",
    }));
  },

  async createMenu(formData) {
    return await this.request(this.baseUrl, {
      method: "POST",
      body: formData,
    });
  },

  async updateMenu(id, formData) {
    formData.append("_method", "PUT");

    return await this.request(`${this.baseUrl}/${id}`, {
      method: "POST",
      body: formData,
    });
  },

  async deleteMenu(id) {
    return await this.request(`${this.baseUrl}/${id}`, {
      method: "DELETE",
    });
  },
});
