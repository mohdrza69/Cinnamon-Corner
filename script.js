const CART_KEY = "cafeCart";
const grid = document.getElementById("menuGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilters = document.getElementById("categoryFilters");
const vegFilter = document.getElementById("vegFilter");
const sortPrice = document.getElementById("sortPrice");
const favToggle = document.getElementById("favToggle");
const noResults = document.getElementById("noResults");
const cartBar = document.getElementById("cartBar");
const cartCountEl = document.getElementById("cartcount");
const cartTotalEl = document.getElementById("cart-total");
const viewCartBtn = document.getElementById("viewCartBtn");
const cartDialog = document.getElementById("cartDialog");
const closeCartBtn = document.getElementById("closeCartBtn");
const cartItemsEl = document.getElementById("cartItems");
const dialogCartTotalEl = document.getElementById("dialogCartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

let activeCategory = "All";
let activeVeg = "all";
let showingFavorites = false;
let favorites = new Set(JSON.parse(localStorage.getItem("cafeFavorites") || "[]"));

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function updateCartBar() {
  const cart = getCart();
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const total = cart.reduce((sum, line) => sum + line.qty * line.price, 0);
  cartCountEl.textContent = count;
  cartTotalEl.textContent = total;
  cartBar.classList.toggle("visible", count > 0);
  renderCartDialog();
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find((line) => line.id === item.id);
  if (existing) existing.qty += 1;
  else cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  saveCart(cart);
  updateCartBar();
}

function changeQuantity(id, amount) {
  const cart = getCart();
  const item = cart.find((line) => line.id === id);
  if (!item) return;
  item.qty += amount;
  saveCart(cart.filter((line) => line.qty > 0));
  updateCartBar();
}

function renderCartDialog() {
  const cart = getCart();
  const total = cart.reduce((sum, line) => sum + line.qty * line.price, 0);
  dialogCartTotalEl.textContent = total;
  cartItemsEl.innerHTML = cart.length
    ? cart.map((line) => `
      <article class="cart-item">
        <div><h3>${line.name}</h3><p>₹${line.price} each</p></div>
        <div class="quantity-controls">
          <button data-cart-action="decrease" data-id="${line.id}" aria-label="Decrease ${line.name}">−</button>
          <span>${line.qty}</span>
          <button data-cart-action="increase" data-id="${line.id}" aria-label="Increase ${line.name}">+</button>
        </div>
        <strong>₹${line.price * line.qty}</strong>
      </article>`).join("")
    : '<p class="empty-cart">Your cart is empty.</p>';
}

function saveFavorites() {
  localStorage.setItem("cafeFavorites", JSON.stringify([...favorites]));
}

function getVisibleItems() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const items = menuItems.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const matchesVeg = activeVeg === "all" || (activeVeg === "veg" ? item.veg : !item.veg);
    const matchesSearch = `${item.name} ${item.description}`.toLowerCase().includes(searchTerm);
    return matchesCategory && matchesVeg && matchesSearch && (!showingFavorites || favorites.has(item.id));
  });

  if (sortPrice.value === "low-high") items.sort((a, b) => a.price - b.price);
  if (sortPrice.value === "high-low") items.sort((a, b) => b.price - a.price);
  return items;
}

function renderMenu() {
  const items = getVisibleItems();
  grid.innerHTML = "";
  noResults.classList.toggle("hidden", items.length > 0);

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "menu-card";
    card.innerHTML = `
      <div class="card-image"><img src="${item.image}" alt="${item.name}" loading="lazy"></div>
      <div class="card-top-row">
        <h3>${item.name}</h3>
        <span class="veg-dot ${item.veg ? "" : "non-veg"}" title="${item.veg ? "Vegetarian" : "Non-vegetarian"}"></span>
      </div>
      <p class="desc">${item.description}</p>
      <div class="card-bottom-row">
        <span class="price">${item.price}</span>
        <div class="card-actions">
          <button class="fav-star ${favorites.has(item.id) ? "active" : ""}" data-favorite="${item.id}" aria-label="Toggle favorite">${favorites.has(item.id) ? "♥" : "♡"}</button>
          <button class="add-btn" data-add="${item.id}">Add to Order</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

categoryFilters.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-btn");
  if (!button) return;
  activeCategory = button.dataset.category;
  categoryFilters.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.toggle("active", btn === button));
  renderMenu();
});

vegFilter.addEventListener("click", (event) => {
  const button = event.target.closest(".veg-btn");
  if (!button) return;
  activeVeg = button.dataset.veg;
  vegFilter.querySelectorAll(".veg-btn").forEach((btn) => btn.classList.toggle("active", btn === button));
  renderMenu();
});

grid.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  const favoriteButton = event.target.closest("[data-favorite]");
  if (addButton) {
    const item = menuItems.find((menuItem) => menuItem.id === Number(addButton.dataset.add));
    addToCart(item);
    addButton.textContent = "Added ✓";
    setTimeout(() => { addButton.textContent = "Add to Order"; }, 900);
  }
  if (favoriteButton) {
    const id = Number(favoriteButton.dataset.favorite);
    favorites.has(id) ? favorites.delete(id) : favorites.add(id);
    saveFavorites();
    renderMenu();
  }
});

searchInput.addEventListener("input", renderMenu);
sortPrice.addEventListener("change", renderMenu);
favToggle.addEventListener("click", () => {
  showingFavorites = !showingFavorites;
  favToggle.classList.toggle("active", showingFavorites);
  favToggle.textContent = showingFavorites ? "Show All Items" : "♡ Show Favorites";
  renderMenu();
});

function openCart() {
  renderCartDialog();
  if (typeof cartDialog.showModal === "function") cartDialog.showModal();
  else {
    cartDialog.removeAttribute("hidden");
    cartDialog.classList.add("is-open");
  }
}

function closeCart() {
  if (typeof cartDialog.close === "function") cartDialog.close();
  else {
    cartDialog.setAttribute("hidden", "");
    cartDialog.classList.remove("is-open");
  }
}

viewCartBtn.addEventListener("click", openCart);

closeCartBtn.addEventListener("click", closeCart);
cartDialog.addEventListener("click", (event) => {
  if (event.target === cartDialog) closeCart();
});
cartItemsEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  changeQuantity(Number(button.dataset.id), button.dataset.cartAction === "increase" ? 1 : -1);
});

checkoutBtn.addEventListener("click", () => {
  const cart = getCart();
  if (!cart.length) return;
  const total = cart.reduce((sum, line) => sum + line.qty * line.price, 0);
  saveCart([]);
  updateCartBar();
  closeCart();
  window.alert(`Order placed successfully! Total: ₹${total}`);
});

renderMenu();
updateCartBar();
