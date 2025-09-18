// -------------------- HELPERS --------------------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const qs = id => document.getElementById(id);

function uid(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

async function sha256(str) {
  const enc = new TextEncoder();
  const data = enc.encode(str);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// -------------------- STORAGE --------------------
const store = {
  getUsers: () => JSON.parse(localStorage.getItem('users') || '[]'),
  saveUsers: (u) => localStorage.setItem('users', JSON.stringify(u)),
  getCart: () => JSON.parse(localStorage.getItem('cart') || '[]'),
  saveCart: (c) => localStorage.setItem('cart', JSON.stringify(c)),
  getOrders: () => JSON.parse(localStorage.getItem('orders') || '[]'),
  saveOrders: (o) => localStorage.setItem('orders', JSON.stringify(o)),
  setCurrentUser: (u) => localStorage.setItem('currentUser', JSON.stringify(u)),
  getCurrentUser: () => JSON.parse(localStorage.getItem('currentUser') || 'null'),
  clearCurrentUser: () => localStorage.removeItem('currentUser'),
};

// -------------------- UI: модалки --------------------
function openModal(id, mode = '') {
  const m = qs(id);
  if (!m) return;
  m.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  if (id === 'loginModal') {
    m.dataset.mode = mode || m.dataset.mode || 'login';
    const h2 = m.querySelector('h2');
    const submit = m.querySelector('button[type="submit"]');
    if (m.dataset.mode === 'register') {
      if (h2) h2.textContent = 'Регистрация';
      if (submit) submit.textContent = 'Зарегистрироваться';
    } else {
      if (h2) h2.textContent = 'Вход';
      if (submit) submit.textContent = 'Войти';
    }
  }
  setTimeout(() => m.querySelectorAll('input, button')[0]?.focus(), 50);
}
function closeModal(id) {
  const m = qs(id);
  if (!m) return;
  m.style.display = 'none';
  document.body.style.overflow = '';
}
function closeAllModals() {
  $$('.modal').forEach(mm => mm.style.display = 'none');
  document.body.style.overflow = '';
}
document.addEventListener('click', (e) => {
  if (e.target.classList && e.target.classList.contains('close')) {
    const modal = e.target.closest('.modal');
    if (modal) closeModal(modal.id);
  }
  if (e.target.classList && e.target.classList.contains('modal')) {
    closeModal(e.target.id);
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllModals(); });

// -------------------- AUTH --------------------
async function registerUser({ username, email, password }) {
  const users = store.getUsers();
  if (email && users.some(u => u.email === email)) throw new Error('Пользователь с таким email уже существует.');
  if (users.some(u => u.username === username)) throw new Error('Имя пользователя уже занято.');
  const passHash = await sha256(password);
  const newUser = { id: uid('u_'), username, email: email || `${username}@local`, passHash, createdAt: Date.now() };
  users.push(newUser);
  store.saveUsers(users);
  store.setCurrentUser({ id: newUser.id, username: newUser.username, email: newUser.email });
  return newUser;
}
async function loginUser({ emailOrUsername, password }) {
  const users = store.getUsers();
  const user = users.find(u => u.email === emailOrUsername || u.username === emailOrUsername);
  if (!user) throw new Error('Пользователь не найден.');
  const hash = await sha256(password);
  if (hash !== user.passHash) throw new Error('Неверный пароль.');
  store.setCurrentUser({ id: user.id, username: user.username, email: user.email });
  return user;
}
function logout() { store.clearCurrentUser(); updateAuthUI(); }

// -------------------- AUTH UI --------------------
function updateAuthUI() {
  const user = store.getCurrentUser();
  const users = store.getUsers();
  $$('.actions').forEach(actions => {
    // сохранить существующий бургер (если он внутри .actions)
    const existingBurger = actions.querySelector('.burger');
    actions.innerHTML = '';

    // добавим кнопки в actions
    if (!users.length) {
      const regBtn = document.createElement('button');
      regBtn.className = 'btn btn-outline';
      regBtn.id = 'registerBtn';
      regBtn.textContent = 'Регистрация';
      regBtn.addEventListener('click', () => openModal('loginModal', 'register'));
      actions.appendChild(regBtn);
    } else if (!user) {
      const loginBtn = document.createElement('button');
      loginBtn.className = 'btn btn-outline';
      loginBtn.id = 'loginBtn';
      loginBtn.textContent = 'Вход';
      loginBtn.addEventListener('click', () => openModal('loginModal', 'login'));
      actions.appendChild(loginBtn);
    } else {
      const orderBtn = document.createElement('button');
      orderBtn.className = 'btn btn-primary';
      orderBtn.id = 'payBtn';
      orderBtn.textContent = 'Заказать';
      orderBtn.addEventListener('click', () => {
        const cart = store.getCart();
        if (!cart.length) { alert('Корзина пуста. Добавьте товары перед оплатой.'); return; }
        openModal('payModal');
      });
      const cartBtn = document.createElement('button');
      cartBtn.className = 'btn btn-outline';
      cartBtn.id = 'cartBtn';
      cartBtn.textContent = 'Корзина';
      cartBtn.addEventListener('click', () => { openModal('cartModal'); renderCartModal(); });
      actions.appendChild(orderBtn);
      actions.appendChild(cartBtn);
      ensureCartBadge();
    }

    // если бургер был внутри, вернуть его в конец actions
    if (existingBurger) actions.appendChild(existingBurger);
  });
}

// -------------------- CART --------------------
function addToCart(product) {
  const cart = store.getCart();
  const existing = cart.find(it => it.name === product.name);
  if (existing) existing.quantity = (existing.quantity || 1) + (product.quantity || 1);
  else cart.push({ ...product, quantity: product.quantity || 1 });
  store.saveCart(cart);
  updateCartBadge();
  renderCartModal();
}
function updateCartItem(name, qty) {
  const cart = store.getCart();
  const idx = cart.findIndex(it => it.name === name);
  if (idx === -1) return;
  if (qty <= 0) cart.splice(idx, 1);
  else cart[idx].quantity = qty;
  store.saveCart(cart);
  updateCartBadge();
  renderCartModal();
}
function clearCart() { store.saveCart([]); updateCartBadge(); renderCartModal(); }
function ensureCartBadge() {
  let badge = qs('cartCount');
  if (!badge) {
    const actions = document.querySelector('.actions');
    if (!actions) return;
    badge = document.createElement('span');
    badge.id = 'cartCount';
    badge.style.cssText = 'display:inline-block; min-width:22px; padding:2px 8px; font-weight:700; border-radius:999px; background:#111827; color:#fff; margin-left:6px; font-size:12px;';
    const cartBtn = qs('cartBtn');
    if (cartBtn) cartBtn.insertAdjacentElement('afterend', badge);
    else actions.appendChild(badge);
  }
  updateCartBadge();
}
function updateCartBadge() {
  const badge = qs('cartCount');
  if (!badge) return;
  const cart = store.getCart();
  const qty = cart.reduce((s, it) => s + (it.quantity || 0), 0);
  badge.textContent = qty || '';
}
function renderCartModal() {
  const modal = qs('cartModal');
  if (!modal) return;
  const list = qs('cartItems');
  const totalEl = qs('cartTotal');
  if (!list || !totalEl) return;
  const cart = store.getCart();
  list.innerHTML = '';
  if (!cart.length) { list.innerHTML = '<li>Корзина пуста</li>'; totalEl.textContent = '0'; return; }
  let total = 0;
  cart.forEach(item => {
    const li = document.createElement('li');
    li.style.display = 'flex'; li.style.justifyContent = 'space-between'; li.style.alignItems = 'center'; li.style.marginBottom = '10px';
    li.innerHTML = `
      <div style="display:flex; gap:10px; align-items:center;">
        <img src="${item.img || ''}" alt="${item.name}" style="width:54px;height:54px;object-fit:cover;border-radius:8px;">
        <div>
          <div style="font-weight:700">${item.name}</div>
          <div style="font-size:13px;color:#666">$ ${(item.price || 0).toFixed(2)}</div>
        </div>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
        <button class="cart-decr" data-name="${item.name}">-</button>
        <span style="min-width:26px;text-align:center">${item.quantity}</span>
        <button class="cart-incr" data-name="${item.name}">+</button>
        <button class="cart-remove" data-name="${item.name}" style="margin-left:8px;color:#a00;background:transparent;border:0;cursor:pointer">✕</button>
      </div>
    `;
    list.appendChild(li);
    total += (item.price || 0) * (item.quantity || 1);
  });
  totalEl.textContent = `$ ${total.toFixed(2)}`;
  $$('.cart-incr', list).forEach(b => b.addEventListener('click', () => { const it = store.getCart().find(x => x.name === b.dataset.name); if (it) updateCartItem(it.name, (it.quantity || 1) + 1); }));
  $$('.cart-decr', list).forEach(b => b.addEventListener('click', () => { const it = store.getCart().find(x => x.name === b.dataset.name); if (it) updateCartItem(it.name, (it.quantity || 1) - 1); }));
  $$('.cart-remove', list).forEach(b => b.addEventListener('click', () => updateCartItem(b.dataset.name, 0)));
}

// -------------------- PAYMENT --------------------
function setupPayment() {
  const payForm = qs('paymentForm') || qs('fakePaymentForm');
  if (!payForm) return;
  payForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const card = payForm.querySelector('[name="card"]')?.value?.trim();
    const exp = payForm.querySelector('[name="exp"]')?.value?.trim();
    const cvv = payForm.querySelector('[name="cvv"]')?.value?.trim();
    const resultEl = qs('paymentResult');
    if (!card || !exp || !cvv) { if (resultEl) { resultEl.style.display = 'block'; resultEl.textContent = 'Пожалуйста заполните все поля.'; resultEl.style.color = 'red'; } return; }
    if (!/^\d{13,19}$/.test(card.replace(/\s+/g, ''))) { if (resultEl) { resultEl.style.display = 'block'; resultEl.textContent = 'Неверный номер карты.'; resultEl.style.color = 'red'; } return; }
    const total = parseFloat((qs('cartTotal')?.textContent) || '0');
    const orders = store.getOrders();
    const currentUser = store.getCurrentUser();
    const cart = store.getCart();
    const order = { id: uid('order_'), userId: currentUser?.id || null, items: cart, total: total, createdAt: Date.now(), status: 'paid' };
    orders.push(order);
    store.saveOrders(orders);
    clearCart();
    if (resultEl) { resultEl.style.display = 'block'; resultEl.style.color = 'green'; resultEl.textContent = 'Оплата прошла успешно! Спасибо :)'; }
    setTimeout(() => { closeAllModals(); if (store.getCurrentUser()) window.location.href = 'dashboard.html'; }, 900);
  });
}

// -------------------- FILTERS --------------------
function setupFilters() {
  const searchInput = qs('searchInput');
  const minInput = qs('minPrice');
  const maxInput = qs('maxPrice');
  const categoryBtns = $$('.filter-btn');
  const cards = $$('.card');
  function applyFilter() {
    const q = searchInput?.value.trim().toLowerCase() || '';
    const min = parseFloat(minInput?.value || '0');
    const max = parseFloat(maxInput?.value || '999999');
    const category = categoryBtns?.find(b => b.classList.contains('active'))?.dataset?.category || null;
    (cards || []).forEach(card => {
      const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
      const priceText = (card.querySelector('.price')?.textContent || '').replace(/[^\d.,]/g, '').replace(',', '.');
      const price = parseFloat(priceText) || 0;
      const cardCategory = card.dataset?.category || '';
      const matchesQ = !q || title.includes(q);
      const matchesPrice = price >= min && price <= max;
      const matchesCategory = !category || cardCategory === category;
      card.style.display = (matchesQ && matchesPrice && matchesCategory) ? '' : 'none';
    });
  }
  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (minInput) minInput.addEventListener('change', applyFilter);
  if (maxInput) maxInput.addEventListener('change', applyFilter);
  if (categoryBtns && categoryBtns.length) categoryBtns.forEach(b => b.addEventListener('click', () => { categoryBtns.forEach(x => x.classList.remove('active')); b.classList.add('active'); applyFilter(); }));
}

// -------------------- GLOBAL EVENTS --------------------
function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    let node = e.target, addBtn = null;
    while (node && node !== document) { if (node.matches && node.matches('.add-to-cart')) { addBtn = node; break; } node = node.parentNode; }
    if (addBtn) {
      const product = {
        name: addBtn.dataset.name || addBtn.closest('.card')?.querySelector('h3')?.textContent || 'Товар',
        price: parseFloat(addBtn.dataset.price || addBtn.closest('.card')?.querySelector('.price')?.textContent?.replace(/[^\d.,]/g, '').replace(',', '.') || 0),
        img: addBtn.dataset.img || addBtn.closest('.card')?.querySelector('img')?.src || '',
        quantity: 1
      };
      addToCart(product);
      const prev = addBtn.textContent;
      addBtn.textContent = 'Добавлено ✓'; addBtn.disabled = true;
      setTimeout(() => { addBtn.textContent = prev; addBtn.disabled = false; }, 900);
      return;
    }
    if (e.target.closest && (e.target.closest('#cartBtn') || /корзин/i.test(e.target.textContent || ''))) { openModal('cartModal'); renderCartModal(); return; }
    if (e.target.closest && e.target.closest('#payBtn')) { if (!store.getCart().length) { alert('Корзина пуста. Добавьте товары перед оплатой.'); return; } openModal('payModal'); return; }
    if (e.target.closest && e.target.closest('#loginBtn')) { openModal('loginModal', 'login'); return; }
    if (e.target.closest && e.target.closest('#registerBtn')) { openModal('loginModal', 'register'); return; }
  });
}

// -------------------- AUTH FORMS --------------------
function setupAuthForms() {
  const loginForm = qs('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = Object.fromEntries(new FormData(loginForm).entries());
      const mode = qs('loginModal')?.dataset?.mode || 'login';
      const username = (fd.username || fd.email || '').trim();
      const password = fd.password || '';
      try {
        if (mode === 'register') {
          const email = fd.email || `${username}@local`;
          await registerUser({ username, email, password });
          updateAuthUI(); closeModal('loginModal'); alert('Регистрация успешна! Вы автоматически вошли.');
        } else {
          await loginUser({ emailOrUsername: username, password });
          updateAuthUI(); closeModal('loginModal'); alert('Вход выполнен');
        }
      } catch (err) { alert(err.message || 'Ошибка'); }
    });
  }
}

// -------------------- BURGER HELPERS (original preserved) --------------------
function createBurgerElement() {
  const btn = document.createElement('button');
  btn.id = 'burger';
  btn.className = 'burger';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Открыть меню');
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.className = 'burger-line';
    btn.appendChild(span);
  }
  return btn;
}

function ensureSingleBurger() {
  const all = Array.from(document.querySelectorAll('#burger'));
  if (all.length > 1) {
    all.slice(1).forEach(el => el.remove());
  }
  let burger = qs('burger');
  if (!burger) {
    // пытаемся вставить в .actions, если есть; иначе — в .header-row
    const headerRow = document.querySelector('.header-row');
    const actions = headerRow?.querySelector('.actions') || document.querySelector('.actions');
    burger = createBurgerElement();
    if (actions) actions.appendChild(burger);
    else if (headerRow) headerRow.appendChild(burger);
    else document.body.appendChild(burger);
  }
  return burger;
}

// -------------------- SIDE MENU (auto-create if missing) --------------------
function ensureSideMenu() {
  let side = qs('sideMenu');
  if (side) return side;

  // создаём панель и копируем ссылки из navMenu, если он есть
  const nav = qs('navMenu');
  side = document.createElement('div');
  side.id = 'sideMenu';
  side.className = 'side-menu';
  // добавляем минимальные inline-стили на случай, если CSS не подключен
  Object.assign(side.style, {
    position: 'fixed',
    top: '0',
    right: '-100%',
    width: '260px',
    height: '100%',
    background: '#fff',
    boxShadow: '-2px 0 8px rgba(0,0,0,0.2)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '20px',
    transition: 'right .3s ease-in-out',
    zIndex: 9999,
  });

  const navInner = document.createElement('nav');
  if (nav) {
    // клонируем ссылки
    nav.querySelectorAll('a').forEach(a => {
      const a2 = a.cloneNode(true);
      // если у клонированной ссылки был target/_attrs — сохраняем
      navInner.appendChild(a2);
    });
  } else {
    // запасные ссылки
    const links = [
      { href: '#products', text: 'Продукты' },
      { href: '#about', text: 'О нас' },
      { href: '#how', text: 'Как это работает' },
      { href: '#contact', text: 'Контакты' }
    ];
    links.forEach(l => {
      const a = document.createElement('a');
      a.href = l.href; a.textContent = l.text;
      navInner.appendChild(a);
    });
  }
  side.appendChild(navInner);

  const closeBtn = document.createElement('button');
  closeBtn.id = 'closeMenu';
  closeBtn.className = 'close-btn';
  closeBtn.textContent = 'Закрыть';
  // минимальные стили для кнопки на случай отсутствия CSS
  Object.assign(closeBtn.style, {
    marginTop: 'auto',
    padding: '12px',
    width: '100%',
    background: '#ff6600',
    color: '#fff',
    border: 'none',
    fontSize: '16px',
    borderRadius: '6px',
    cursor: 'pointer'
  });

  side.appendChild(closeBtn);
  document.body.appendChild(side);

  return side;
}

// -------------------- BURGER MENU (updated to use sideMenu) --------------------
function setupBurgerMenu() {
  // создаём/гарантируем один бургер
  const burger = ensureSingleBurger();
  if (!burger) return;

  // создаём/гарантируем боковую панель (если её нет, создадим на лету)
  const sideMenu = ensureSideMenu();
  const closeMenu = qs('closeMenu');
  // флаг, чтобы не навешивать обработчики повторно
  if (!burger.dataset._burgerBound) {
    burger.addEventListener('click', () => {
      // открываем боковую панель
      sideMenu.classList.add('open');
      // если есть inline-style right, меняем его (на всякий случай)
      sideMenu.style.right = '0';
      burger.classList.add('active');
      burger.setAttribute('aria-expanded', 'true');
    });
    burger.dataset._burgerBound = '1';
  }

  // Обработчик кнопки Закрыть
  if (closeMenu && !closeMenu.dataset._bound) {
    closeMenu.addEventListener('click', () => {
      sideMenu.classList.remove('open');
      sideMenu.style.right = '-100%';
      burger.classList.remove('active');
      burger.setAttribute('aria-expanded', 'false');
    });
    closeMenu.dataset._bound = '1';
  }

  // Закрываем меню при клике по ссылке внутри боковой панели
  sideMenu.querySelectorAll('a').forEach(link => {
    if (!link.dataset._sideLinkBound) {
      link.addEventListener('click', () => {
        sideMenu.classList.remove('open');
        sideMenu.style.right = '-100%';
        burger.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
      });
      link.dataset._sideLinkBound = '1';
    }
  });

  // Закрыть при клике вне панели (клик по документу)
  if (!document.body.dataset._sideDocBound) {
    document.addEventListener('click', (e) => {
      if (
        sideMenu.classList.contains('open') &&
        !sideMenu.contains(e.target) &&
        !burger.contains(e.target)
      ) {
        sideMenu.classList.remove('open');
        sideMenu.style.right = '-100%';
        burger.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
    document.body.dataset._sideDocBound = '1';
  }
}

// -------------------- INIT --------------------
function init() {
  updateAuthUI();
  ensureCartBadge();
  bindGlobalEvents();
  setupAuthForms();
  setupPayment();
  setupFilters();
  setupBurgerMenu();

  if ((location.pathname.endsWith('dashboard.html') || location.pathname.endsWith('/dashboard.html'))) {
    const user = store.getCurrentUser();
    if (!user) { window.location.href = 'index.html'; setTimeout(() => openModal('loginModal', 'login'), 200); return; }
    qs('welcomeMessage') && (qs('welcomeMessage').textContent = `Добро пожаловать, ${user.username}!`);
    qs('profileName') && (qs('profileName').textContent = user.username || '—');
    qs('profileEmail') && (qs('profileEmail').textContent = user.email || '—');
    qs('profileDate') && (qs('profileDate').textContent = new Date(user.createdAt).toLocaleString());
    qs('logoutBtn')?.addEventListener('click', () => { logout(); window.location.href = 'index.html'; });
    const orderList = qs('orderList');
    if (orderList) {
      orderList.innerHTML = '';
      const orders = store.getOrders().filter(o => o.userId === user.id);
      if (!orders.length) orderList.innerHTML = '<p>Заказов пока нет.</p>';
      else orders.forEach(o => {
        const div = document.createElement('div');
        div.className = 'order-item';
        div.style.cssText = 'border:1px solid #ccc; padding:10px; margin-bottom:10px; border-radius:6px;';
        div.innerHTML = `<div><b>ID:</b> ${o.id}</div><div><b>Дата:</b> ${new Date(o.createdAt).toLocaleString()}</div><div><b>Сумма:</b> $${o.total.toFixed(2)}</div><div><b>Статус:</b> ${o.status}</div>`;
        orderList.appendChild(div);
      });
    }
  }
  renderCartModal();
}

document.addEventListener('DOMContentLoaded', init);
