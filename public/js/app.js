/* CloudShop — Frontend App */
(function () {
  'use strict';

  const state = {
    products: [],
    categories: [],
    activeCategory: 'all',
    search: '',
    sort: 'id',
    cartOpen: false,
  };

  const SESSION_ID = (() => {
    let id = localStorage.getItem('sessionId');
    if (!id) {
      if (window.crypto && typeof crypto.randomUUID === 'function') {
        try { id = crypto.randomUUID(); } catch (e) { /* HTTP */ }
      }
      if (!id) id = 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('sessionId', id);
    }
    return id;
  })();

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Bir hata oluştu');
    return data;
  }

  function formatPrice(n) {
    return parseFloat(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function stockBadge(stock) {
    if (stock === 0) return '<span class="stock-badge stock-out">Tükendi</span>';
    if (stock <= 10) return `<span class="stock-badge stock-low">${stock} adet</span>`;
    return `<span class="stock-badge stock-ok">Stokta</span>`;
  }

  function toast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    $('#toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  /* ── Products ── */
  async function loadProducts() {
    const params = new URLSearchParams({ sort: state.sort });
    if (state.search) params.set('search', state.search);
    if (state.activeCategory !== 'all') params.set('category', state.activeCategory);

    const grid = $('#products-grid');
    try {
      const data = await api(`/api/products?${params}`);
      state.products = data.products;
      state.categories = data.categories || [];

      $('#stat-products').textContent = data.total;
      $('#product-summary').textContent = `${data.total} ürün listeleniyor`;
      renderCategories();
      renderProducts();
    } catch (err) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><p>${escapeHtml(err.message)}</p></div>`;
    }
  }

  function renderCategories() {
    const el = $('#categories');
    const chips = ['all', ...state.categories].map((cat) => {
      const label = cat === 'all' ? 'Tümü' : cat;
      const active = state.activeCategory === cat ? ' active' : '';
      return `<button class="category-chip${active}" data-category="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
    });
    el.innerHTML = chips.join('');
    el.querySelectorAll('.category-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.category;
        loadProducts();
      });
    });
  }

  function renderProducts() {
    const grid = $('#products-grid');
    if (!state.products.length) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p>Aramanızla eşleşen ürün bulunamadı.</p></div>';
      return;
    }

    grid.innerHTML = state.products.map((p) => `
      <article class="product-card" data-id="${p.id}">
        <div class="product-image">
          <span class="product-category">${escapeHtml(p.category || 'Genel')}</span>
          ${p.image_emoji || '📦'}
        </div>
        <div class="product-body">
          <h3>${escapeHtml(p.name)}</h3>
          <p class="product-desc">${escapeHtml(p.description || '')}</p>
          <div class="product-footer">
            <div class="product-price">${formatPrice(p.price)}</div>
            ${stockBadge(p.stock)}
          </div>
          <div class="product-actions">
            <button class="btn btn-outline btn-sm btn-detail" data-id="${p.id}">Detay</button>
            <button class="btn btn-primary btn-sm btn-add" data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
              ${p.stock === 0 ? 'Tükendi' : 'Sepete Ekle'}
            </button>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.btn-add').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(+btn.dataset.id));
    });
    grid.querySelectorAll('.btn-detail').forEach((btn) => {
      btn.addEventListener('click', () => openProductModal(+btn.dataset.id));
    });
  }

  async function openProductModal(id) {
    try {
      const { product: p } = await api(`/api/products/${id}`);
      $('#modal-body').innerHTML = `
        <div class="modal-product">
          <div class="modal-product-header">
            <div class="modal-emoji">${p.image_emoji || '📦'}</div>
            <div>
              <span class="product-category" style="position:static;display:inline-block;margin-bottom:.5rem">${escapeHtml(p.category || 'Genel')}</span>
              <h2>${escapeHtml(p.name)}</h2>
              ${stockBadge(p.stock)}
            </div>
          </div>
          <div class="product-price">${formatPrice(p.price)} <small>/ adet</small></div>
          <p>${escapeHtml(p.description || '')}</p>
          <button class="btn btn-primary btn-block btn-add-modal" ${p.stock === 0 ? 'disabled' : ''}>
            ${p.stock === 0 ? 'Stokta Yok' : 'Sepete Ekle'}
          </button>
        </div>
      `;
      $('#modal-body').querySelector('.btn-add-modal')?.addEventListener('click', async () => {
        await addToCart(p.id);
        closeModal('#product-modal');
      });
      openModal('#product-modal');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ── Cart ── */
  async function addToCart(productId) {
    try {
      await api('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ sessionId: SESSION_ID, productId, quantity: 1 }),
      });
      toast('Ürün sepete eklendi');
      loadCart();
      openCart();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function updateCartQty(productId, quantity) {
    try {
      await api(`/api/cart/${SESSION_ID}/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      });
      loadCart();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadCart() {
    try {
      const { items, total } = await api(`/api/cart/${SESSION_ID}`);
      $('#cart-count').textContent = items.reduce((s, i) => s + i.quantity, 0);
      const body = $('#cart-items');

      if (!items.length) {
        body.innerHTML = `
          <div class="cart-empty">
            <div class="cart-empty-icon">🛒</div>
            <p>Sepetiniz boş</p>
            <span>Ürün ekleyerek alışverişe başlayın</span>
          </div>`;
        $('#cart-total').textContent = '0,00 ₺';
        $('#checkout-btn').disabled = true;
        return;
      }

      const productEmojis = Object.fromEntries(state.products.map((p) => [p.id, p.image_emoji || '📦']));

      body.innerHTML = items.map((i) => `
        <div class="cart-item">
          <div class="cart-item-emoji">${productEmojis[i.product_id] || '📦'}</div>
          <div class="cart-item-info">
            <div class="cart-item-name">${escapeHtml(i.name)}</div>
            <div class="cart-item-price">${formatPrice(i.unit_price || i.price)} / adet</div>
            <div class="qty-control">
              <button class="qty-btn qty-minus" data-id="${i.product_id}" data-qty="${i.quantity}">−</button>
              <span class="qty-value">${i.quantity}</span>
              <button class="qty-btn qty-plus" data-id="${i.product_id}" data-qty="${i.quantity}">+</button>
            </div>
          </div>
          <div class="cart-item-total">${formatPrice(i.line_total)}</div>
        </div>
      `).join('');

      body.querySelectorAll('.qty-minus').forEach((btn) => {
        btn.addEventListener('click', () => updateCartQty(+btn.dataset.id, +btn.dataset.qty - 1));
      });
      body.querySelectorAll('.qty-plus').forEach((btn) => {
        btn.addEventListener('click', () => updateCartQty(+btn.dataset.id, +btn.dataset.qty + 1));
      });

      $('#cart-total').textContent = formatPrice(total);
      $('#checkout-btn').disabled = false;
    } catch {
      /* sepet bos olabilir */
    }
  }

  async function checkout() {
    const btn = $('#checkout-btn');
    btn.disabled = true;
    btn.textContent = 'İşleniyor...';
    try {
      const { order } = await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ sessionId: SESSION_ID }),
      });
      closeCart();
      $('#success-message').textContent =
        `Sipariş numaranız: #${order.id} — Toplam: ${formatPrice(order.total_amount)}`;
      openModal('#success-modal');
      loadCart();
      loadProducts();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Siparişi Tamamla';
    }
  }

  /* ── UI helpers ── */
  function openCart() {
    state.cartOpen = true;
    $('#cart-drawer').classList.add('open');
    $('#cart-overlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    state.cartOpen = false;
    $('#cart-drawer').classList.remove('open');
    $('#cart-overlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  function openModal(sel) {
    const m = $(sel);
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeModal(sel) {
    const m = $(sel);
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
  }

  /* ── Init ── */
  function init() {
    $('#cart-toggle').addEventListener('click', openCart);
    $('#cart-close').addEventListener('click', closeCart);
    $('#cart-overlay').addEventListener('click', closeCart);
    $('#checkout-btn').addEventListener('click', checkout);
    $('#modal-close').addEventListener('click', () => closeModal('#product-modal'));
    $('#modal-backdrop').addEventListener('click', () => closeModal('#product-modal'));
    $('#success-close').addEventListener('click', () => closeModal('#success-modal'));
    $('#success-backdrop').addEventListener('click', () => closeModal('#success-modal'));

    $('#search-input').addEventListener('input', debounce((e) => {
      state.search = e.target.value.trim();
      loadProducts();
    }, 350));

    $('#sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      loadProducts();
    });

    loadProducts();
    loadCart();

    api('/api/info').then((d) => {
      $('#instance-badge').textContent = d.instance;
      $('#footer-instance').textContent = `Instance: ${d.instance}`;
    }).catch(() => {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
