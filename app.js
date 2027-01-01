(() => {
  const shop = window.SHOP_CONFIG;
  const categories = window.MENU_CATEGORIES || [];
  const accessories = window.ACCESSORIES || [];
  const CART_STORAGE_KEY = "embe_bakes_cart_v2";

  const state = {
    searchQuery: "",
    activeCategory: "all",
    selectedProduct: null,
    selectedModalOptIdx: 0,
    selectedCardOptIdx: {}, // { productId: optionIndex }
    cart: loadCart(),
    globalNote: "",
  };

  // DOM Elements
  const pillarsBento = document.getElementById("pillarsBento");
  const menuSectionsContainer = document.getElementById("menuSectionsContainer");
  const accessoriesGrid = document.getElementById("accessoriesGrid");
  const emptySearchState = document.getElementById("emptySearchState");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const categoryTabs = document.getElementById("categoryTabs");
  const countAllEl = document.getElementById("countAll");
  const menuResultSummary = document.getElementById("menuResultSummary");
  const currentYearEl = document.getElementById("currentYear");

  // Modal Elements
  const orderModal = document.getElementById("orderModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalProductContent = document.getElementById("modalProductContent");
  const modalImg = document.getElementById("modalImg");
  const modalCategory = document.getElementById("modalCategory");
  const modalTitle = document.getElementById("modalTitle");
  const modalVariant = document.getElementById("modalVariant");
  const modalPrice = document.getElementById("modalPrice");
  const modalDesc = document.getElementById("modalDesc");
  const modalOptionsWrap = document.getElementById("modalOptionsWrap");
  const modalOptionsGrid = document.getElementById("modalOptionsGrid");
  const modalQty = document.getElementById("modalQty");
  const qtyMinusBtn = document.getElementById("qtyMinusBtn");
  const qtyPlusBtn = document.getElementById("qtyPlusBtn");
  const modalNote = document.getElementById("modalNote");
  const modalSubtotal = document.getElementById("modalSubtotal");
  const addToCartFromModalBtn = document.getElementById("addToCartFromModalBtn");

  // Cart Drawer & Floating Bar Elements
  const openCartBtn = document.getElementById("openCartBtn");
  const navCartCount = document.getElementById("navCartCount");
  const cartDrawer = document.getElementById("cartDrawer");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const cartItemCountText = document.getElementById("cartItemCountText");
  const cartEmptyState = document.getElementById("cartEmptyState");
  const cartFilledState = document.getElementById("cartFilledState");
  const cartDrawerFooter = document.getElementById("cartDrawerFooter");
  const cartItemsList = document.getElementById("cartItemsList");
  const cartAddonsPills = document.getElementById("cartAddonsPills");
  const cartGlobalNote = document.getElementById("cartGlobalNote");
  const orderMessagePreview = document.getElementById("orderMessagePreview");
  const cartTotalPrice = document.getElementById("cartTotalPrice");
  const checkoutIgBtn = document.getElementById("checkoutIgBtn");
  const copyOnlyBtn = document.getElementById("copyOnlyBtn");
  const drawerCopyFeedback = document.getElementById("drawerCopyFeedback");
  const browseMenuFromCartBtn = document.getElementById("browseMenuFromCartBtn");

  const floatingCartBar = document.getElementById("floatingCartBar");
  const floatingCartCount = document.getElementById("floatingCartCount");
  const floatingCartTotal = document.getElementById("floatingCartTotal");
  const toastBanner = document.getElementById("toastBanner");

  let toastTimer = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage errors
    }
  }

  function formatVnd(amount) {
    if (amount === 0) return "Miễn phí";
    return amount.toLocaleString("vi-VN") + " đ";
  }

  function formatShortK(amount) {
    if (amount === 0) return "Miễn phí";
    return Math.round(amount / 1000) + "k";
  }

  function normalizeText(str) {
    return (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function getSelectedOption(product) {
    const opts = product.options || [];
    const idx = state.selectedCardOptIdx[product.id] || 0;
    return opts[idx] || opts[0] || { label: "", price: 0 };
  }

  function findProductById(productId) {
    for (const cat of categories) {
      const found = cat.items.find((item) => item.id === productId);
      if (found) return { product: found, category: cat };
    }
    return null;
  }

  function showToast(message) {
    toastBanner.textContent = message;
    toastBanner.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.hidden = true;
    }, 2400);
  }

  function addEntryToCart({ id, name, variant, price, image, qty = 1, note = "" }) {
    const cleanNote = (note || "").trim();
    const existing = state.cart.find(
      (entry) =>
        entry.id === id &&
        entry.variant === variant &&
        (entry.note || "") === cleanNote
    );

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id,
        name,
        variant,
        price,
        image,
        qty,
        note: cleanNote,
      });
    }

    saveCart();
    renderCart();
    showToast(`Đã thêm ${qty}x ${name}${variant ? ` (${variant})` : ""} ✓`);
  }

  function updateCartItemQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveCart();
    renderCart();
  }

  function buildOrderMessage() {
    if (state.cart.length === 0) return "";
    const total = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const lines = ["Chào em bé bakes, mình muốn đặt các món sau:"];

    state.cart.forEach((item) => {
      const lineTotal = formatVnd(item.price * item.qty);
      let line = `• ${item.qty}x ${item.name}${item.variant ? ` (${item.variant})` : ""} — ${lineTotal}`;
      if (item.note) {
        line += ` [Ghi chú: ${item.note}]`;
      }
      lines.push(line);
    });

    lines.push(`Tổng tạm tính: ${formatVnd(total)}`);
    if (state.globalNote.trim()) {
      lines.push(`Ghi chú thêm: ${state.globalNote.trim()}`);
    }
    lines.push("Tiệm kiểm tra đơn giúp mình nhé!");
    return lines.join("\n");
  }

  function renderAccessories() {
    if (accessoriesGrid) {
      accessoriesGrid.innerHTML = accessories
        .map(
          (acc) => `
          <button type="button" class="accessory-chip" data-acc-id="${acc.id}">
            <span>+ ${acc.name}</span>
            <span class="acc-price">${formatShortK(acc.price)}</span>
          </button>
        `
        )
        .join("");

      accessoriesGrid.querySelectorAll("[data-acc-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const acc = accessories.find((a) => a.id === btn.dataset.accId);
          if (acc) {
            addEntryToCart({
              id: acc.id,
              name: acc.name,
              variant: acc.variant,
              price: acc.price,
              image: acc.image,
              qty: 1,
            });
          }
        });
      });
    }

    if (cartAddonsPills) {
      cartAddonsPills.innerHTML = accessories
        .map(
          (acc) => `
          <button type="button" class="cart-addon-pill" data-cart-acc="${acc.id}">
            + ${acc.name} (${formatShortK(acc.price)})
          </button>
        `
        )
        .join("");

      cartAddonsPills.querySelectorAll("[data-cart-acc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const acc = accessories.find((a) => a.id === btn.dataset.cartAcc);
          if (acc) {
            addEntryToCart({
              id: acc.id,
              name: acc.name,
              variant: acc.variant,
              price: acc.price,
              image: acc.image,
              qty: 1,
            });
          }
        });
      });
    }
  }

  function renderCart() {
    const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    navCartCount.textContent = String(totalQty);
    floatingCartCount.textContent = String(totalQty);
    floatingCartTotal.textContent = formatVnd(totalAmount);
    floatingCartBar.hidden = totalQty === 0;

    if (totalQty === 0) {
      cartItemCountText.textContent = "Chưa có món nào trong giỏ";
      cartEmptyState.hidden = false;
      cartFilledState.hidden = true;
      cartDrawerFooter.hidden = true;
      return;
    }

    cartItemCountText.textContent = `${totalQty} món đã chọn · Tạm tính ${formatVnd(totalAmount)}`;
    cartEmptyState.hidden = true;
    cartFilledState.hidden = false;
    cartDrawerFooter.hidden = false;
    cartTotalPrice.textContent = formatVnd(totalAmount);

    cartItemsList.innerHTML = state.cart
      .map(
        (item, idx) => `
        <li class="cart-item">
          <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
          <div>
            <div class="cart-item-top">
              <h4 class="cart-item-name">${item.name}</h4>
              <button type="button" class="cart-item-remove" data-remove-idx="${idx}" aria-label="Xóa món">&times;</button>
            </div>
            <p class="cart-item-variant">${item.variant}</p>
            ${item.note ? `<p class="cart-item-note">Ghi chú: ${item.note}</p>` : ""}
            <div class="cart-item-bottom">
              <span class="cart-item-price">${formatVnd(item.price * item.qty)}</span>
              <div class="mini-stepper">
                <button type="button" data-qty-idx="${idx}" data-delta="-1" aria-label="Giảm">−</button>
                <span>${item.qty}</span>
                <button type="button" data-qty-idx="${idx}" data-delta="1" aria-label="Tăng">+</button>
              </div>
            </div>
          </div>
        </li>
      `
      )
      .join("");

    cartItemsList.querySelectorAll("[data-remove-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        removeCartItem(Number(btn.dataset.removeIdx));
      });
    });

    cartItemsList.querySelectorAll("[data-qty-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateCartItemQty(Number(btn.dataset.qtyIdx), Number(btn.dataset.delta));
      });
    });

    orderMessagePreview.textContent = buildOrderMessage();
  }

  function renderPillars() {
    if (!pillarsBento) return;
    pillarsBento.innerHTML = categories
      .map((cat, idx) => {
        const thumb = cat.items[0]?.image || "assets/images/logo.jpg";
        const num = String(idx + 1).padStart(2, "0");
        return `
          <button type="button" class="pillar-tile" data-pillar-cat="${cat.id}">
            <div class="pillar-top">
              <img src="${thumb}" alt="${cat.title}" class="pillar-thumb" />
              <span class="pillar-num">${num}</span>
            </div>
            <div>
              <h3 class="pillar-title">${cat.title}</h3>
              <p class="pillar-meta">${cat.summary || cat.meta}</p>
            </div>
            <span class="pillar-go">Xem ${cat.items.length} món &rarr;</span>
          </button>
        `;
      })
      .join("");

    pillarsBento.querySelectorAll(".pillar-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        setCategory(tile.dataset.pillarCat);
        document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderProductCard(item) {
    const selectedOpt = getSelectedOption(item);
    const activeIdx = state.selectedCardOptIdx[item.id] || 0;
    const cardImage = selectedOpt.image || item.image;
    const badgeHtml = item.badge
      ? `<span class="floating-badge badge-${item.badge}">${item.badgeLabel}</span>`
      : "";

    const optionsHtml =
      item.options.length > 1
        ? `<div class="card-options-row" role="group" aria-label="Chọn kích cỡ">
            ${item.options
              .map(
                (opt, i) => `
              <button
                type="button"
                class="card-opt-pill ${i === activeIdx ? "active" : ""}"
                data-opt-product="${item.id}"
                data-opt-idx="${i}"
              >${opt.label}</button>
            `
              )
              .join("")}
          </div>`
        : `<p class="boutique-card-variant">${selectedOpt.label}</p>`;

    return `
      <article class="boutique-card" data-product-id="${item.id}" tabindex="0" role="button" aria-label="Xem chi tiết ${item.name}">
        <div class="boutique-card-img">
          ${badgeHtml}
          <img src="${cardImage}" alt="${item.name}" data-img-for="${item.id}" loading="lazy" />
        </div>
        <div class="boutique-card-body">
          <h3 class="boutique-card-name">${item.name}</h3>
          ${optionsHtml}
          <p class="boutique-card-note">${item.description || ""}</p>
          <div class="boutique-card-footer">
            <span class="boutique-price" data-price-for="${item.id}">${formatVnd(selectedOpt.price)}</span>
            <button type="button" class="boutique-pick-btn" data-quick-add="${item.id}">+ Thêm</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderMenu() {
    const query = normalizeText(state.searchQuery.trim());
    let totalVisible = 0;

    const sectionsHtml = categories
      .filter((cat) => state.activeCategory === "all" || cat.id === state.activeCategory)
      .map((cat) => {
        const filteredItems = cat.items.filter((item) => {
          if (!query) return true;
          const optLabels = (item.options || []).map((o) => o.label).join(" ");
          const haystack = normalizeText(
            `${cat.title} ${item.subgroup || ""} ${item.name} ${optLabels} ${item.description || ""}`
          );
          return haystack.includes(query);
        });

        if (filteredItems.length === 0) return "";
        totalVisible += filteredItems.length;

        // Group by subgroup if present
        const hasSubgroups = filteredItems.some((item) => Boolean(item.subgroup));
        let bodyHtml = "";

        if (hasSubgroups) {
          const groupOrder = [];
          const groupMap = {};
          filteredItems.forEach((item) => {
            const key = item.subgroup || "Khác";
            if (!groupMap[key]) {
              groupMap[key] = [];
              groupOrder.push(key);
            }
            groupMap[key].push(item);
          });

          bodyHtml = groupOrder
            .map(
              (groupName) => `
              <div class="subgroup-block">
                <h4 class="subgroup-heading">${groupName}</h4>
                <div class="boutique-card-grid">
                  ${groupMap[groupName].map(renderProductCard).join("")}
                </div>
              </div>
            `
            )
            .join("");
        } else {
          bodyHtml = `<div class="boutique-card-grid">${filteredItems
            .map(renderProductCard)
            .join("")}</div>`;
        }

        return `
          <div class="category-group" id="${cat.id}">
            <div class="category-group-head">
              <h3 class="category-group-title">${cat.title}</h3>
              <span class="category-group-meta">${filteredItems.length} món · ${cat.meta.split("·")[1]?.trim() || ""}</span>
            </div>
            ${bodyHtml}
          </div>
        `;
      })
      .join("");

    menuSectionsContainer.innerHTML = sectionsHtml;
    emptySearchState.hidden = totalVisible > 0;

    if (menuResultSummary) {
      if (query) {
        menuResultSummary.textContent = `Tìm thấy ${totalVisible} món cho "${state.searchQuery.trim()}"`;
      } else {
        menuResultSummary.textContent = `Đang hiển thị ${totalVisible} món nhà làm`;
      }
    }

    // Inline size option buttons on cards
    menuSectionsContainer.querySelectorAll("[data-opt-product]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pid = btn.dataset.optProduct;
        const idx = Number(btn.dataset.optIdx);
        state.selectedCardOptIdx[pid] = idx;

        const res = findProductById(pid);
        if (!res) return;
        const opt = res.product.options[idx];

        const card = btn.closest(".boutique-card");
        if (card) {
          card.querySelectorAll("[data-opt-product]").forEach((b) => {
            b.classList.toggle("active", Number(b.dataset.optIdx) === idx);
          });
          const priceEl = card.querySelector(`[data-price-for="${pid}"]`);
          if (priceEl && opt) priceEl.textContent = formatVnd(opt.price);
          const imgEl = card.querySelector(`[data-img-for="${pid}"]`);
          if (imgEl && opt) {
            imgEl.src = opt.image || res.product.image;
          }
        }
      });
    });

    // Quick add buttons
    menuSectionsContainer.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const res = findProductById(btn.dataset.quickAdd);
        if (!res) return;
        const opt = getSelectedOption(res.product);
        addEntryToCart({
          id: res.product.id,
          name: res.product.name,
          variant: opt.label,
          price: opt.price,
          image: opt.image || res.product.image,
          qty: 1,
        });
      });
    });

    // Card click opens detail modal
    menuSectionsContainer.querySelectorAll(".boutique-card").forEach((card) => {
      const openHandler = () => {
        const res = findProductById(card.dataset.productId);
        if (res) openProductModal(res.product, res.category.title);
      };
      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });
    });
  }

  function updateModalPricing() {
    if (!state.selectedProduct) return;
    const opt =
      state.selectedProduct.options[state.selectedModalOptIdx] ||
      state.selectedProduct.options[0];
    const qty = parseInt(modalQty.value, 10) || 1;
    modalImg.src = opt.image || state.selectedProduct.image;
    modalVariant.textContent =
      (state.selectedProduct.subgroup ? `${state.selectedProduct.subgroup} · ` : "") +
      opt.label;
    modalPrice.textContent = formatVnd(opt.price);
    modalSubtotal.textContent = formatVnd(opt.price * qty);
  }

  function openProductModal(product, categoryTitle) {
    state.selectedProduct = product;
    state.selectedModalOptIdx = state.selectedCardOptIdx[product.id] || 0;
    modalProductContent.hidden = false;

    modalImg.src = product.image;
    modalImg.alt = product.name;
    modalCategory.textContent = categoryTitle;
    modalTitle.textContent = product.name;
    modalDesc.textContent = product.description || "";
    modalQty.value = "1";
    modalNote.value = "";

    if (product.options.length > 1) {
      modalOptionsWrap.hidden = false;
      modalOptionsGrid.innerHTML = product.options
        .map(
          (opt, idx) => `
          <button
            type="button"
            class="modal-opt-btn ${idx === state.selectedModalOptIdx ? "active" : ""}"
            data-modal-opt-idx="${idx}"
          >${opt.label} · ${formatShortK(opt.price)}</button>
        `
        )
        .join("");

      modalOptionsGrid.querySelectorAll("[data-modal-opt-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedModalOptIdx = Number(btn.dataset.modalOptIdx);
          modalOptionsGrid.querySelectorAll("[data-modal-opt-idx]").forEach((b) => {
            b.classList.toggle(
              "active",
              Number(b.dataset.modalOptIdx) === state.selectedModalOptIdx
            );
          });
          updateModalPricing();
        });
      });
    } else {
      modalOptionsWrap.hidden = true;
    }

    updateModalPricing();
    orderModal.hidden = false;
    orderModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    orderModal.hidden = true;
    orderModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openCartDrawer() {
    renderCart();
    drawerCopyFeedback.textContent =
      "Bấm nút trên để tự động copy đơn hàng, sau đó dán (Paste) vào tin nhắn Instagram.";
    cartDrawer.hidden = false;
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeCartDrawer() {
    cartDrawer.hidden = true;
    cartDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function setCategory(catId) {
    state.activeCategory = catId;
    categoryTabs.querySelectorAll(".category-tab").forEach((btn) => {
      const isActive = btn.dataset.category === catId;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    renderMenu();
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function initEvents() {
    if (currentYearEl) {
      currentYearEl.textContent = new Date().getFullYear();
    }

    const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);
    if (countAllEl) {
      countAllEl.textContent = `(${totalItems})`;
    }

    searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      clearSearchBtn.hidden = state.searchQuery.length === 0;
      renderMenu();
    });

    clearSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      searchInput.value = "";
      clearSearchBtn.hidden = true;
      renderMenu();
      searchInput.focus();
    });

    resetFiltersBtn.addEventListener("click", () => {
      state.searchQuery = "";
      searchInput.value = "";
      clearSearchBtn.hidden = true;
      setCategory("all");
    });

    categoryTabs.querySelectorAll(".category-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        setCategory(btn.dataset.category);
      });
    });

    document.querySelectorAll(".mini-footer-links a").forEach((link) => {
      link.addEventListener("click", () => {
        if (state.activeCategory !== "all") setCategory("all");
      });
    });

    // Modal Events
    closeModalBtn.addEventListener("click", closeModal);
    orderModal.addEventListener("click", (e) => {
      if (e.target === orderModal) closeModal();
    });

    qtyMinusBtn.addEventListener("click", () => {
      const v = Math.max(1, parseInt(modalQty.value, 10) - 1);
      modalQty.value = String(v);
      updateModalPricing();
    });

    qtyPlusBtn.addEventListener("click", () => {
      const v = Math.min(20, parseInt(modalQty.value, 10) + 1);
      modalQty.value = String(v);
      updateModalPricing();
    });

    addToCartFromModalBtn.addEventListener("click", () => {
      if (!state.selectedProduct) return;
      const opt =
        state.selectedProduct.options[state.selectedModalOptIdx] ||
        state.selectedProduct.options[0];
      const qty = parseInt(modalQty.value, 10) || 1;
      const note = modalNote.value.trim();
      addEntryToCart({
        id: state.selectedProduct.id,
        name: state.selectedProduct.name,
        variant: opt.label,
        price: opt.price,
        image: opt.image || state.selectedProduct.image,
        qty,
        note,
      });
      closeModal();
    });

    // Cart Drawer Events
    openCartBtn.addEventListener("click", openCartDrawer);
    floatingCartBar.addEventListener("click", openCartDrawer);
    closeCartBtn.addEventListener("click", closeCartDrawer);
    cartDrawer.addEventListener("click", (e) => {
      if (e.target === cartDrawer) closeCartDrawer();
    });

    browseMenuFromCartBtn.addEventListener("click", () => {
      closeCartDrawer();
      document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
    });

    cartGlobalNote.addEventListener("input", (e) => {
      state.globalNote = e.target.value;
      orderMessagePreview.textContent = buildOrderMessage();
    });

    copyOnlyBtn.addEventListener("click", async () => {
      const ok = await copyText(buildOrderMessage());
      showToast(ok ? "Đã copy nội dung đơn hàng ✓" : "Bạn hãy bôi đen và copy đoạn tin nhắn nhé");
    });

    checkoutIgBtn.addEventListener("click", async () => {
      const msg = buildOrderMessage();
      if (!msg) return;
      const ok = await copyText(msg);
      drawerCopyFeedback.textContent = ok
        ? "✓ Đã copy đơn hàng! Đang mở Instagram @embes_bakes — bạn chỉ cần Dán (Paste) & Gửi."
        : "Đang mở Instagram @embes_bakes — bạn copy khung tin nhắn bên trên rồi dán gửi nhé.";
      window.open(shop.instagramUrl, "_blank", "noopener,noreferrer");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!orderModal.hidden) closeModal();
        if (!cartDrawer.hidden) closeCartDrawer();
      }
    });
  }

  renderPillars();
  renderAccessories();
  initEvents();
  renderMenu();
  renderCart();
})();
