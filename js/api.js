window.MenuApi = Object.freeze({
  async getMenus() {
    const response = await fetch("./api/menus.php", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error("API menu mengirim respons JSON yang tidak valid.");
    }

    if (!response.ok) {
      const message =
        payload && typeof payload === "object" && typeof payload.error === "string"
          ? payload.error
          : `API menu mengembalikan status ${response.status}.`;
      throw new Error(message);
    }

    if (!Array.isArray(payload)) {
      throw new Error("Format data menu dari API tidak valid.");
    }

    return payload;
  },
});
