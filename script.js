const STORAGE_KEYS = {
  cart: 'pizza.shop.cart',
  checkout: 'pizza.shop.checkout',
};

const CHECKOUT_DEFAULTS = {
  fullName: '',
  phone: '',
  email: '',
  serviceType: 'delivery',
  address: '',
  city: '',
  notes: '',
  paymentMethod: 'card',
};

const buttonResetTimers = new WeakMap();

const navbar = document.querySelector('.navbar');
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');
const revealElements = document.querySelectorAll('.reveal');
const heroPizza = document.querySelector('.hero-pizza-img');
const sections = document.querySelectorAll('section[id]');

const orderButtons = document.querySelectorAll('.btn-buy[data-id]');
const cartTrigger = document.getElementById('cartTrigger');
const cartCount = document.getElementById('cartCount');
const cartDrawer = document.getElementById('cartDrawer');
const drawerClose = document.getElementById('drawerClose');
const appOverlay = document.getElementById('appOverlay');
const drawerSteps = document.querySelectorAll('.drawer-step');
const drawerPanels = document.querySelectorAll('.drawer-panel');
const cartItems = document.getElementById('cartItems');
const cartEmptyState = document.getElementById('cartEmptyState');
const cartContent = document.getElementById('cartContent');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartDelivery = document.getElementById('cartDelivery');
const cartTax = document.getElementById('cartTax');
const cartTotal = document.getElementById('cartTotal');
const deliveryMessage = document.getElementById('deliveryMessage');
const continueShopping = document.getElementById('continueShopping');
const goToCheckout = document.getElementById('goToCheckout');
const checkoutForm = document.getElementById('checkoutForm');
const deliveryFields = document.getElementById('deliveryFields');
const backToCart = document.getElementById('backToCart');
const paymentForm = document.getElementById('paymentForm');
const backToCheckout = document.getElementById('backToCheckout');
const cardFields = document.getElementById('cardFields');
const cardNameInput = document.getElementById('cardName');
const cardNumberInput = document.getElementById('cardNumber');
const cardExpiryInput = document.getElementById('cardExpiry');
const cardCvvInput = document.getElementById('cardCvv');
const placeOrderBtn = document.getElementById('placeOrderBtn');
const paymentOrderSummary = document.getElementById('paymentOrderSummary');
const successMessage = document.getElementById('successMessage');
const successSummary = document.getElementById('successSummary');
const closeSuccess = document.getElementById('closeSuccess');
const cartAnnouncement = document.getElementById('cartAnnouncement');

const products = Array.from(orderButtons).reduce((catalog, button) => {
  const { id, name, price, image, description } = button.dataset;
  catalog[id] = {
    id,
    name,
    price: Number(price),
    image,
    description,
  };
  return catalog;
}, {});

const state = {
  cart: hydrateCart(loadStorage(STORAGE_KEYS.cart, [])),
  checkout: hydrateCheckout(loadStorage(STORAGE_KEYS.checkout, {})),
  currentStep: 'cart',
  lastOrder: null,
};

// ===== Shared UI =====
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });
}

if (hamburger && navLinks) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('active');
  });
}

document.querySelectorAll('.nav-links a').forEach((link) => {
  link.addEventListener('click', () => {
    hamburger?.classList.remove('active');
    navLinks?.classList.remove('active');
  });
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function handleAnchorClick(event) {
    const targetSelector = (this.getAttribute('href') || '').trim();
    if (!targetSelector) return;

    event.preventDefault();

    if (targetSelector === '#') {
      if (this.classList.contains('logo')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    try {
      const target = document.querySelector(targetSelector);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (error) {
      console.warn(`Skipping unsupported anchor target: ${targetSelector}`, error);
    }
  });
});

const revealOnScroll = () => {
  revealElements.forEach((element) => {
    const elementTop = element.getBoundingClientRect().top;
    if (elementTop < window.innerHeight - 100) {
      element.classList.add('active');
    }
  });
};

window.addEventListener('scroll', revealOnScroll);
window.addEventListener('load', revealOnScroll);

const animateCounters = () => {
  document.querySelectorAll('.stat h3').forEach((counter) => {
    const target = Number(counter.getAttribute('data-target'));
    if (!target) return;

    const suffix = counter.getAttribute('data-suffix') || '';
    let current = 0;
    const increment = target / 60;

    const updateCounter = () => {
      current += increment;
      if (current < target) {
        counter.innerText = Math.ceil(current) + suffix;
        requestAnimationFrame(updateCounter);
      } else {
        counter.innerText = target + suffix;
      }
    };

    updateCounter();
  });
};

const statsSection = document.querySelector('.hero-stats');
if (statsSection) {
  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounters();
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  statsObserver.observe(statsSection);
}

if (heroPizza) {
  window.addEventListener('mousemove', (event) => {
    const x = (event.clientX / window.innerWidth - 0.5) * 20;
    const y = (event.clientY / window.innerHeight - 0.5) * 20;
    heroPizza.style.transform = `translate(${x}px, ${y}px)`;
  });
}

window.addEventListener('scroll', () => {
  let current = '';

  sections.forEach((section) => {
    const sectionTop = section.offsetTop - 200;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  document.querySelectorAll('.nav-links a').forEach((link) => {
    link.style.color = '';
    if (link.getAttribute('href') === `#${current}`) {
      link.style.color = 'var(--red)';
    }
  });
});

// ===== Ordering Flow =====
orderButtons.forEach((button) => {
  button.dataset.defaultLabel = button.textContent.trim();
  button.addEventListener('click', () => {
    addToCart(button.dataset.id);
    animateAddButton(button);
    openDrawer('cart');
  });
});

cartTrigger?.addEventListener('click', () => {
  openDrawer('cart');
});

drawerClose?.addEventListener('click', closeDrawer);
appOverlay?.addEventListener('click', closeDrawer);
continueShopping?.addEventListener('click', closeDrawer);
closeSuccess?.addEventListener('click', closeDrawer);

goToCheckout?.addEventListener('click', () => {
  if (!state.cart.length) return;
  setStep('checkout');
});

backToCart?.addEventListener('click', () => {
  setStep('cart');
});

backToCheckout?.addEventListener('click', () => {
  setStep('checkout');
});

cartItems?.addEventListener('click', (event) => {
  const actionButton = event.target.closest('button[data-action]');
  if (!actionButton) return;

  const { action, id } = actionButton.dataset;
  const cartItem = state.cart.find((item) => item.id === id);
  if (!cartItem) return;

  if (action === 'increase') {
    cartItem.quantity += 1;
    announce(`${cartItem.name} quantity increased to ${cartItem.quantity}.`);
  }

  if (action === 'decrease') {
    cartItem.quantity -= 1;
    if (cartItem.quantity <= 0) {
      state.cart = state.cart.filter((item) => item.id !== id);
      announce(`${cartItem.name} removed from your cart.`);
    } else {
      announce(`${cartItem.name} quantity decreased to ${cartItem.quantity}.`);
    }
  }

  if (action === 'remove') {
    state.cart = state.cart.filter((item) => item.id !== id);
    announce(`${cartItem.name} removed from your cart.`);
  }

  persistCart();
  renderCart();
});

checkoutForm?.addEventListener('input', persistCheckoutDetails);
checkoutForm?.addEventListener('change', persistCheckoutDetails);
checkoutForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  persistCheckoutDetails();

  if (!checkoutForm.reportValidity()) return;

  setStep('payment');
});

paymentForm?.addEventListener('change', () => {
  const selectedMethod = paymentForm.elements.paymentMethod.value || 'card';
  state.checkout.paymentMethod = selectedMethod;
  persistCheckout();
  syncPaymentMethod();
  renderPaymentSummary();
});

paymentForm?.addEventListener('submit', (event) => {
  event.preventDefault();

  const selectedMethod = paymentForm.elements.paymentMethod.value || 'card';
  state.checkout.paymentMethod = selectedMethod;
  persistCheckout();

  if (!validatePaymentForm(selectedMethod)) return;

  placeDemoOrder();
});

[cardNameInput, cardNumberInput, cardExpiryInput, cardCvvInput].forEach((input) => {
  input?.addEventListener('input', () => {
    input.setCustomValidity('');
  });
});

cardNumberInput?.addEventListener('input', () => {
  const digits = cardNumberInput.value.replace(/\D/g, '').slice(0, 16);
  cardNumberInput.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
});

cardExpiryInput?.addEventListener('input', () => {
  const digits = cardExpiryInput.value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    cardExpiryInput.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  } else {
    cardExpiryInput.value = digits;
  }
});

cardCvvInput?.addEventListener('input', () => {
  cardCvvInput.value = cardCvvInput.value.replace(/\D/g, '').slice(0, 4);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && cartDrawer?.classList.contains('open')) {
    closeDrawer();
  }
});

renderCart();
populateCheckoutForm();
syncPaymentMethod();
document.body.dataset.appReady = 'true';

function addToCart(productId) {
  const product = products[productId];
  if (!product) return;

  const existingItem = state.cart.find((item) => item.id === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    state.cart.push({ ...product, quantity: 1 });
  }

  persistCart();
  renderCart();
  announce(`${product.name} added to your cart.`);
}

function animateAddButton(button) {
  const defaultLabel = button.dataset.defaultLabel || 'Add to Cart';
  const existingTimer = buttonResetTimers.get(button);
  if (existingTimer) {
    window.clearTimeout(existingTimer);
  }

  button.textContent = 'Added ✓';
  button.style.background = '#4CAF50';

  const timerId = window.setTimeout(() => {
    button.textContent = defaultLabel;
    button.style.background = '';
  }, 1400);

  buttonResetTimers.set(button, timerId);
}

function openDrawer(step = 'cart') {
  renderCart();
  populateCheckoutForm();
  syncPaymentMethod();
  setStep(state.cart.length ? step : 'cart');

  if (appOverlay) {
    appOverlay.hidden = false;
    requestAnimationFrame(() => {
      appOverlay.classList.add('is-visible');
    });
  }

  cartDrawer?.classList.add('open');
  cartDrawer?.setAttribute('aria-hidden', 'false');
  document.body.classList.add('drawer-open');
}

function closeDrawer() {
  cartDrawer?.classList.remove('open');
  cartDrawer?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('drawer-open');
  appOverlay?.classList.remove('is-visible');

  window.setTimeout(() => {
    if (appOverlay && !appOverlay.classList.contains('is-visible')) {
      appOverlay.hidden = true;
    }
  }, 300);

  if (state.currentStep === 'success') {
    state.lastOrder = null;
    resetPaymentForm();
    setStep('cart');
  }
}

function setStep(step) {
  const availableStep = !state.cart.length && step !== 'success' ? 'cart' : step;
  state.currentStep = availableStep;

  const stepOrder = ['cart', 'checkout', 'payment', 'success'];
  const activeIndex = stepOrder.indexOf(availableStep);

  drawerPanels.forEach((panel) => {
    const isActive = panel.dataset.step === availableStep;
    panel.hidden = !isActive;
    panel.classList.toggle('is-active', isActive);
  });

  drawerSteps.forEach((pill, index) => {
    pill.classList.toggle('is-active', index === activeIndex);
    pill.classList.toggle('is-complete', index < activeIndex);
  });

  if (availableStep === 'payment') {
    renderPaymentSummary();
  }

  if (availableStep === 'success' && state.lastOrder) {
    renderSuccess(state.lastOrder);
  }
}

function renderCart() {
  const hasItems = state.cart.length > 0;
  const totals = calculateTotals();

  if (cartEmptyState) cartEmptyState.hidden = hasItems;
  if (cartContent) cartContent.hidden = !hasItems;
  if (goToCheckout) goToCheckout.disabled = !hasItems;

  updateCartBadge();

  if (!hasItems) {
    if (cartItems) cartItems.innerHTML = '';
    updateTotalsUI(totals);
    renderPaymentSummary();
    if (state.currentStep !== 'success') {
      setStep('cart');
    }
    return;
  }

  if (cartItems) {
    cartItems.innerHTML = state.cart.map((item) => `
      <article class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-main">
          <div class="cart-item-copy">
            <div>
              <h3>${item.name}</h3>
              <p>${formatCurrency(item.price)} each</p>
            </div>
            <button class="line-link" type="button" data-action="remove" data-id="${item.id}">Remove</button>
          </div>
          <div class="cart-item-footer">
            <div class="qty-control" aria-label="${item.name} quantity controls">
              <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Decrease ${item.name} quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-action="increase" data-id="${item.id}" aria-label="Increase ${item.name} quantity">+</button>
            </div>
            <strong>${formatCurrency(item.price * item.quantity)}</strong>
          </div>
        </div>
      </article>
    `).join('');
  }

  updateTotalsUI(totals);
  renderPaymentSummary();
}

function updateTotalsUI(totals) {
  if (cartSubtotal) cartSubtotal.textContent = formatCurrency(totals.subtotal);
  if (cartDelivery) cartDelivery.textContent = totals.delivery === 0 ? 'Free' : formatCurrency(totals.delivery);
  if (cartTax) cartTax.textContent = formatCurrency(totals.tax);
  if (cartTotal) cartTotal.textContent = formatCurrency(totals.total);

  if (deliveryMessage) {
    if (totals.subtotal === 0) {
      deliveryMessage.textContent = 'Add pizzas to unlock free delivery over $35.';
    } else if (state.checkout.serviceType === 'pickup') {
      deliveryMessage.textContent = 'Pickup selected: your order will be ready in about 20 to 25 minutes.';
    } else if (totals.delivery === 0) {
      deliveryMessage.textContent = 'Free delivery unlocked. Nice choice.';
    } else {
      deliveryMessage.textContent = 'Delivery adds $4.99 until your subtotal reaches $35.';
    }
  }
}

function updateCartBadge() {
  const itemCount = state.cart.reduce((total, item) => total + item.quantity, 0);
  if (cartCount) {
    cartCount.textContent = itemCount;
    cartCount.dataset.empty = String(itemCount === 0);
  }

  cartTrigger?.setAttribute(
    'aria-label',
    `Open cart with ${itemCount} item${itemCount === 1 ? '' : 's'}`
  );
}

function populateCheckoutForm() {
  if (!checkoutForm) return;

  checkoutForm.elements.fullName.value = state.checkout.fullName;
  checkoutForm.elements.phone.value = state.checkout.phone;
  checkoutForm.elements.email.value = state.checkout.email;
  checkoutForm.elements.address.value = state.checkout.address;
  checkoutForm.elements.city.value = state.checkout.city;
  checkoutForm.elements.notes.value = state.checkout.notes;

  const deliveryRadio = checkoutForm.querySelector('input[name="serviceType"][value="delivery"]');
  const pickupRadio = checkoutForm.querySelector('input[name="serviceType"][value="pickup"]');

  if (state.checkout.serviceType === 'pickup') {
    pickupRadio.checked = true;
  } else {
    deliveryRadio.checked = true;
  }

  syncServiceType();
}

function persistCheckoutDetails() {
  if (!checkoutForm) return;

  const formData = new FormData(checkoutForm);
  state.checkout = {
    ...state.checkout,
    fullName: String(formData.get('fullName') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    serviceType: String(formData.get('serviceType') || 'delivery'),
    address: String(formData.get('address') || '').trim(),
    city: String(formData.get('city') || '').trim(),
    notes: String(formData.get('notes') || '').trim(),
  };

  syncServiceType();
  persistCheckout();
  renderCart();
}

function syncServiceType() {
  const isDelivery = state.checkout.serviceType === 'delivery';
  if (deliveryFields) {
    deliveryFields.hidden = !isDelivery;
  }

  const addressInput = checkoutForm?.elements.address;
  const cityInput = checkoutForm?.elements.city;
  if (addressInput) addressInput.required = isDelivery;
  if (cityInput) cityInput.required = isDelivery;
}

function syncPaymentMethod() {
  if (!paymentForm) return;

  const selectedMethod = state.checkout.paymentMethod || 'card';
  const methodInput = paymentForm.querySelector(`input[name="paymentMethod"][value="${selectedMethod}"]`);
  if (methodInput) {
    methodInput.checked = true;
  }

  const isCard = selectedMethod === 'card';
  if (cardFields) {
    cardFields.hidden = !isCard;
  }

  [cardNameInput, cardNumberInput, cardExpiryInput, cardCvvInput].forEach((input) => {
    if (input) {
      input.required = isCard;
      input.setCustomValidity('');
    }
  });

  if (placeOrderBtn) {
    placeOrderBtn.textContent = isCard ? 'Place Demo Order' : 'Confirm Cash Order';
  }
}

function renderPaymentSummary() {
  if (!paymentOrderSummary) return;

  if (!state.cart.length) {
    paymentOrderSummary.innerHTML = `
      <h4>No pizzas yet</h4>
      <p>Add items to your cart before moving to payment.</p>
    `;
    return;
  }

  const totals = calculateTotals();
  const serviceLabel = state.checkout.serviceType === 'pickup' ? 'Pickup' : 'Delivery';
  const destination = state.checkout.serviceType === 'pickup'
    ? '123 Pizza Street, NYC'
    : (state.checkout.city || 'your address');

  paymentOrderSummary.innerHTML = `
    <h4>Order review</h4>
    <p>${serviceLabel} for ${state.checkout.fullName || 'Guest'}${destination ? ` • ${destination}` : ''}</p>
    <div class="order-review-lines">
      ${state.cart.map((item) => `
        <div class="order-review-item">
          <span>${item.quantity} × ${item.name}</span>
          <strong>${formatCurrency(item.price * item.quantity)}</strong>
        </div>
      `).join('')}
    </div>
    <div class="summary-row">
      <span>Subtotal</span>
      <strong>${formatCurrency(totals.subtotal)}</strong>
    </div>
    <div class="summary-row">
      <span>Delivery</span>
      <strong>${totals.delivery === 0 ? 'Free' : formatCurrency(totals.delivery)}</strong>
    </div>
    <div class="summary-row">
      <span>Estimated tax</span>
      <strong>${formatCurrency(totals.tax)}</strong>
    </div>
    <div class="summary-row total">
      <span>Total due</span>
      <strong>${formatCurrency(totals.total)}</strong>
    </div>
  `;
}

function validatePaymentForm(paymentMethod) {
  if (paymentMethod !== 'card') {
    return true;
  }

  const cardName = cardNameInput?.value.trim() || '';
  const cardNumber = cardNumberInput?.value.replace(/\D/g, '') || '';
  const cardExpiry = cardExpiryInput?.value.trim() || '';
  const cardCvv = cardCvvInput?.value.trim() || '';

  if (!cardNameInput || !cardNumberInput || !cardExpiryInput || !cardCvvInput) {
    return false;
  }

  if (!cardName) {
    cardNameInput.setCustomValidity('Enter the name shown on the demo card.');
    cardNameInput.reportValidity();
    return false;
  }

  if (cardNumber.length !== 16) {
    cardNumberInput.setCustomValidity('Use a 16-digit demo card number.');
    cardNumberInput.reportValidity();
    return false;
  }

  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
    cardExpiryInput.setCustomValidity('Use the MM/YY format for expiry.');
    cardExpiryInput.reportValidity();
    return false;
  }

  if (!/^\d{3,4}$/.test(cardCvv)) {
    cardCvvInput.setCustomValidity('Use a 3 or 4 digit CVV.');
    cardCvvInput.reportValidity();
    return false;
  }

  return true;
}

function placeDemoOrder() {
  if (!placeOrderBtn) return;

  placeOrderBtn.disabled = true;
  const originalLabel = placeOrderBtn.textContent;
  placeOrderBtn.textContent = state.checkout.paymentMethod === 'card' ? 'Processing...' : 'Confirming...';

  window.setTimeout(() => {
    const order = createOrder();
    state.lastOrder = order;
    state.cart = [];
    persistCart();
    renderCart();
    renderSuccess(order);
    resetPaymentForm();
    setStep('success');
    placeOrderBtn.disabled = false;
    placeOrderBtn.textContent = originalLabel;
    announce(`Order ${order.id} confirmed.`);
  }, 700);
}

function createOrder() {
  const totals = calculateTotals();
  const itemCount = state.cart.reduce((total, item) => total + item.quantity, 0);
  const serviceLabel = state.checkout.serviceType === 'pickup' ? 'Pickup' : 'Delivery';
  const paymentLabel = state.checkout.paymentMethod === 'card' ? 'Card Demo' : 'Pay on Delivery';
  const eta = state.checkout.serviceType === 'pickup' ? '20 to 25 minutes' : '30 to 40 minutes';
  const orderId = `PZA-${String(Date.now()).slice(-6)}`;

  return {
    id: orderId,
    itemCount,
    total: formatCurrency(totals.total),
    serviceLabel,
    paymentLabel,
    eta,
    customerName: state.checkout.fullName || 'Guest',
    destination: state.checkout.serviceType === 'pickup'
      ? '123 Pizza Street, NYC'
      : `${state.checkout.address || 'Address pending'}, ${state.checkout.city || 'NYC'}`,
  };
}

function renderSuccess(order) {
  if (!successMessage || !successSummary) return;

  const firstName = order.customerName.split(' ')[0];
  successMessage.textContent = `${firstName}, your demo order ${order.id} is confirmed. Expect ${order.serviceLabel.toLowerCase()} in ${order.eta}.`;

  successSummary.innerHTML = `
    <div class="success-meta-row">
      <span>Order ID</span>
      <strong>${order.id}</strong>
    </div>
    <div class="success-meta-row">
      <span>Items</span>
      <strong>${order.itemCount}</strong>
    </div>
    <div class="success-meta-row">
      <span>Service</span>
      <strong>${order.serviceLabel}</strong>
    </div>
    <div class="success-meta-row">
      <span>Destination</span>
      <strong>${order.destination}</strong>
    </div>
    <div class="success-meta-row">
      <span>Payment</span>
      <strong>${order.paymentLabel}</strong>
    </div>
    <div class="success-meta-row">
      <span>Total</span>
      <strong>${order.total}</strong>
    </div>
  `;
}

function resetPaymentForm() {
  if (!paymentForm) return;

  paymentForm.reset();
  state.checkout.paymentMethod = 'card';
  persistCheckout();
  syncPaymentMethod();
}

function calculateTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const delivery = subtotal === 0
    ? 0
    : state.checkout.serviceType === 'pickup'
      ? 0
      : subtotal >= 35
        ? 0
        : 4.99;
  const tax = subtotal * 0.08;

  return {
    subtotal,
    delivery,
    tax,
    total: subtotal + delivery + tax,
  };
}

function loadStorage(key, fallback) {
  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallback;
  } catch (error) {
    console.warn(`Unable to load ${key}.`, error);
    return fallback;
  }
}

function persistCart() {
  try {
    window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
  } catch (error) {
    console.warn('Unable to save cart state.', error);
  }
}

function persistCheckout() {
  try {
    window.localStorage.setItem(STORAGE_KEYS.checkout, JSON.stringify(state.checkout));
  } catch (error) {
    console.warn('Unable to save checkout state.', error);
  }
}

function hydrateCart(rawCart) {
  if (!Array.isArray(rawCart)) return [];

  return rawCart
    .map((item) => {
      const product = products[item.id];
      if (!product) return null;

      return {
        ...product,
        quantity: Math.max(1, Number(item.quantity) || 1),
      };
    })
    .filter(Boolean);
}

function hydrateCheckout(rawCheckout) {
  if (!rawCheckout || typeof rawCheckout !== 'object') {
    return { ...CHECKOUT_DEFAULTS };
  }

  return {
    ...CHECKOUT_DEFAULTS,
    ...rawCheckout,
  };
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function announce(message) {
  if (!cartAnnouncement) return;
  cartAnnouncement.textContent = '';
  window.setTimeout(() => {
    cartAnnouncement.textContent = message;
  }, 40);
}
