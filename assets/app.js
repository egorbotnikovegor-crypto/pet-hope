(() => {
  const DONATION_RATE = 0.1;
  const USERS_KEY = "pethope_users";
  const SESSION_KEY = "pethope_session";
  const cart = [];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const cartBtn = $("#cartBtn");
  const cartDrawer = $("#cartDrawer");
  const cartBackdrop = $("#cartBackdrop");
  const cartClose = $("#cartClose");
  const cartList = $("#cartList");
  const cartCount = $("#cartCount");
  const cartTotal = $("#cartTotal");
  const cartShelter = $("#cartShelter");
  const cartUserLine = $("#cartUserLine");
  const checkoutBtn = $("#checkoutBtn");
  const toast = $("#toast");
  const menuToggle = $("#menuToggle");
  const nav = $("#nav");

  const authOpenBtn = $("#authOpenBtn");
  const authChip = $("#authChip");
  const authChipName = $("#authChipName");
  const logoutBtn = $("#logoutBtn");
  const authBackdrop = $("#authBackdrop");
  const authModal = $("#authModal");
  const authClose = $("#authClose");
  const authTitle = $("#authTitle");
  const registerForm = $("#registerForm");
  const loginForm = $("#loginForm");
  const registerError = $("#registerError");
  const loginError = $("#loginError");

  if (!cartBtn || !cartDrawer || !cartList || !menuToggle || !nav || !checkoutBtn || !authModal) {
    console.error("[Pet Hope] missing DOM nodes");
    return;
  }

  const formatMoney = (n) =>
    new Intl.NumberFormat("ru-RU").format(Math.round(n)) + " ₽";

  const shelterShare = (price) => Math.round(price * DONATION_RATE);

  const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

  function loadUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  }

  function setSession(user) {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        email: user.email,
        name: user.name,
        phone: user.phone,
        address: user.address,
      })
    );
  }

  function showToast(message) {
    toast.hidden = false;
    toast.textContent = message;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  function showFormError(el, message) {
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || "";
  }

  function updateAuthUI() {
    const user = getSession();
    if (user) {
      authChip.hidden = false;
      authChipName.textContent = user.name;
      if (authOpenBtn) {
        authOpenBtn.hidden = true;
        authOpenBtn.setAttribute("aria-hidden", "true");
      }
      if (cartUserLine) {
        cartUserLine.textContent = `Заказ оформляется на ${user.name} · ${user.email}`;
        cartUserLine.classList.add("is-ok");
      }
      checkoutBtn.textContent = "Оплатить онлайн";
    } else {
      authChip.hidden = true;
      authChipName.textContent = "";
      if (authOpenBtn) {
        authOpenBtn.hidden = false;
        authOpenBtn.removeAttribute("aria-hidden");
      }
      if (cartUserLine) {
        cartUserLine.textContent = "Чтобы оформить заказ, войдите или зарегистрируйтесь.";
        cartUserLine.classList.remove("is-ok");
      }
      checkoutBtn.textContent = "Войти и оплатить";
    }
  }

  function openAuth(tab = "register") {
    closeCart();
    authBackdrop.hidden = false;
    authModal.hidden = false;
    authModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("auth-open");
    switchAuthTab(tab);
    const focusInput =
      tab === "login"
        ? loginForm.querySelector('input[name="email"]')
        : registerForm.querySelector('input[name="name"]');
    focusInput?.focus();
  }

  function closeAuth() {
    authBackdrop.hidden = true;
    authModal.hidden = true;
    authModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("auth-open");
    showFormError(registerError, "");
    showFormError(loginError, "");
  }

  function switchAuthTab(tab) {
    $$("[data-auth-tab]").forEach((btn) => {
      const active = btn.dataset.authTab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const isRegister = tab === "register";
    registerForm.hidden = !isRegister;
    loginForm.hidden = isRegister;
    authTitle.textContent = isRegister ? "Регистрация" : "Вход";
    showFormError(registerError, "");
    showFormError(loginError, "");
  }

  function openCart() {
    cartDrawer.classList.add("is-open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartBackdrop.hidden = false;
  }

  function closeCart() {
    cartDrawer.classList.remove("is-open");
    cartDrawer.setAttribute("aria-hidden", "true");
    cartBackdrop.hidden = true;
  }

  function renderCart() {
    cartList.innerHTML = "";
    let total = 0;

    cart.forEach((item, index) => {
      total += item.price * item.qty;
      const li = document.createElement("li");
      li.className = "cart-item";
      li.innerHTML = `
        <strong>${item.name}</strong>
        <span>${item.qty} × ${formatMoney(item.price)}</span>
        <span>приюту ${formatMoney(shelterShare(item.price) * item.qty)}</span>
        <button type="button" data-remove="${index}">Удалить</button>
      `;
      cartList.appendChild(li);
    });

    cartCount.textContent = String(cart.reduce((s, i) => s + i.qty, 0));
    cartTotal.textContent = formatMoney(total);
    cartShelter.textContent = formatMoney(shelterShare(total));
  }

  function addToCart(item) {
    const existing = cart.find((c) => c.id === item.id && c.name === item.name);
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    renderCart();
    openCart();
    showToast(`В корзине: ${item.name}. Приюту — ${formatMoney(shelterShare(item.price))}`);
  }

  function completeCheckout() {
    const user = getSession();
    if (!user) {
      openAuth("register");
      showToast("Сначала зарегистрируйтесь или войдите — без аккаунта заказ не оформить.");
      return;
    }
    if (!cart.length) {
      showToast("Добавьте хотя бы один товар.");
      return;
    }

    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    showToast(
      `${user.name}, заказ на ${formatMoney(total)} принят. Доставка: ${user.address}. Приюту — ${formatMoney(shelterShare(total))}.`
    );
    cart.length = 0;
    renderCart();
    setTimeout(closeCart, 700);
  }

  // Auth UI events
  authOpenBtn?.addEventListener("click", () => openAuth("login"));
  authClose?.addEventListener("click", closeAuth);
  authBackdrop?.addEventListener("click", closeAuth);

  $$("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
  });

  logoutBtn?.addEventListener("click", () => {
    setSession(null);
    updateAuthUI();
    showToast("Вы вышли из аккаунта.");
  });

  registerForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(registerForm).entries());
    const email = normalizeEmail(data.email);
    const name = String(data.name || "").trim();
    const phone = String(data.phone || "").trim();
    const address = String(data.address || "").trim();
    const password = String(data.password || "");

    if (!name || !email || !phone || !address || password.length < 6) {
      showFormError(registerError, "Заполните все поля. Пароль — не меньше 6 символов.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFormError(registerError, "Проверьте адрес почты.");
      return;
    }

    const users = loadUsers();
    if (users.some((u) => u.email === email)) {
      showFormError(registerError, "Такой email уже зарегистрирован. Войдите.");
      switchAuthTab("login");
      loginForm.email.value = email;
      return;
    }

    const user = { name, email, phone, address, password };
    users.push(user);
    saveUsers(users);
    setSession(user);
    registerForm.reset();
    closeAuth();
    updateAuthUI();
    showToast(`Добро пожаловать, ${name}! Теперь можно оформить заказ.`);
    if (cart.length) openCart();
  });

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(loginForm).entries());
    const email = normalizeEmail(data.email);
    const password = String(data.password || "");
    const user = loadUsers().find((u) => u.email === email && u.password === password);

    if (!user) {
      showFormError(loginError, "Неверная почта или пароль. Или зарегистрируйтесь.");
      return;
    }

    setSession(user);
    loginForm.reset();
    closeAuth();
    updateAuthUI();
    showToast(`С возвращением, ${user.name}!`);
    if (cart.length) openCart();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !authModal.hidden) closeAuth();
  });

  cartList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove]");
    if (!btn) return;
    cart.splice(Number(btn.dataset.remove), 1);
    renderCart();
  });

  cartBtn.addEventListener("click", openCart);
  cartClose.addEventListener("click", closeCart);
  cartBackdrop.addEventListener("click", closeCart);

  menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      nav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });

  $$(".product").forEach((card) => {
    const btn = card.querySelector(".add-to-cart");
    if (!btn) return;

    btn.addEventListener("click", () => {
      const base = {
        id: card.dataset.id,
        name: card.dataset.name,
        price: Number(card.dataset.price),
      };

      if (btn.hasAttribute("data-from-mystery")) {
        const form = $("#mysteryForm");
        const animal = form.animal.value === "cat" ? "кошка" : "собака";
        const size = form.size.value.toUpperCase();
        const breed = form.breed.value.trim();
        base.name = `Mystery Box · ${animal} · ${size}${breed ? " · " + breed : ""}`;
        base.id = `mystery-${animal}-${size}-${breed || "any"}`;
      }

      const photoLabel = card.querySelector("[data-upload-label]");
      if (photoLabel?.dataset.file) {
        base.name += ` · фото: ${photoLabel.dataset.file}`;
      }

      addToCart(base);
    });
  });

  $$(".pet-photo").forEach((input) => {
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      const label = input.closest("label")?.querySelector("[data-upload-label]");
      if (!file || !label) return;
      label.textContent = `Фото: ${file.name}`;
      label.dataset.file = file.name;
      label.classList.add("is-ready");
      showToast("Фото принято (демо). На производстве уйдёт в печать мерча.");
    });
  });

  $("#targetedForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const shelter = form.shelter.selectedOptions[0];
    const kit = form.kit.selectedOptions[0];
    if (!shelter.value || !kit.value) return;

    const price = Number(kit.dataset.price || 0);
    addToCart({
      id: `help-${shelter.value}-${kit.value}`,
      name: `Адресная помощь · ${shelter.textContent} · ${kit.textContent.split("—")[0].trim()}`,
      price,
    });
  });

  checkoutBtn.addEventListener("click", completeCheckout);

  $("#shareAmbassador")?.addEventListener("click", async () => {
    const payload = {
      title: "Бублик ищет дом — Pet Hope",
      text: "Питомец-амбассадор месяца из Кургана. Помогите найти дом — и поддержите приют покупкой в Pet Hope.",
      url: window.location.href + "#ambassador",
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
      } else {
        await navigator.clipboard.writeText(`${payload.title}\n${payload.text}\n${payload.url}`);
        showToast("Ссылка скопирована — можно репостнуть в VK или Telegram.");
      }
    } catch {
      showToast("Ссылка: " + payload.url);
    }
  });

  const revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const piggy = $(".piggy-widget");
  const counters = $$("[data-count]");

  function animateCount(el, to, suffix = "") {
    const duration = 1400;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(from + (to - from) * eased);
      el.textContent = new Intl.NumberFormat("ru-RU").format(value) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (piggy && "IntersectionObserver" in window) {
    const piggyIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          piggy.classList.add("is-on");
          counters.forEach((el) => {
            animateCount(el, Number(el.dataset.count), el.dataset.suffix || "");
          });
          piggyIo.disconnect();
        });
      },
      { threshold: 0.35 }
    );
    piggyIo.observe(piggy);
  } else {
    piggy?.classList.add("is-on");
    counters.forEach((el) => {
      el.textContent =
        new Intl.NumberFormat("ru-RU").format(Number(el.dataset.count)) +
        (el.dataset.suffix || "");
    });
  }

  const header = $(".site-header");
  window.addEventListener(
    "scroll",
    () => {
      header.style.boxShadow =
        window.scrollY > 12 ? "0 8px 24px rgba(74,44,42,0.06)" : "none";
    },
    { passive: true }
  );

  updateAuthUI();
  renderCart();
})();
