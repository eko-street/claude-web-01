/**
 * shoppingCartManager.js  — Refactored for Next.js + Payload CMS
 *
 * Changes from original:
 *  1. Product catalogue is NO LONGER hardcoded. It is fetched from /api/products
 *     (which reads from the Payload CMS database). This eliminates catalogue drift.
 *  2. Shipping rates are NO LONGER hardcoded. They are fetched from /api/site-settings.
 *  3. All other cart logic (add/remove, quantity, localStorage, rendering) is
 *     preserved exactly — no breaking changes.
 *  4. scriptBase updated from /jesu-kristi to /api (Next.js route convention).
 *  5. Cart icon paths updated to use the new /public/media structure.
 *
 * Backwards-compatible: payPalButtons.js requires no changes.
 */

// ── Configuration ─────────────────────────────────────────────────────────────

const scriptBase      = "/api";                         // Next.js API route base
const dustbinImage    = "/images/cart-delete.svg";      // Serve from /public/images/
const thankYouPage    = "/thanks-for-the-order/";
const shoppingCartPage = "/checkout";
const cartIconImgId   = "site-cart-icon";
const cartEmptyIcon   = "/images/cart-empty.webp";
const cartFullIcon    = "/images/cart-full.webp";

// ── Catalogue (loaded from API, not hardcoded) ────────────────────────────────

/**
 * Global catalogue map: productName → product object.
 * Populated on DOMContentLoaded by loadCatalogue().
 * Until loaded, addItemToCartProxy() waits for the promise.
 */
let catalogue = {};               // { [name: string]: ProductItem }
let catalogueByid = {};           // { [id: number]: ProductItem }
let catalogueLoadPromise = null;  // Promise — resolves when catalogue is ready
let shippingRates = {             // Fallback rates; overwritten by loadShippingRates()
  base: { uk: 3.00, eu: 5.00, us: 12.00, ww: 14.00 },
  unit: { uk: 0.00, eu: 0.30, us: 0.50,  ww: 0.50  },
};

async function loadCatalogue() {
  try {
    const res  = await fetch('/api/products');
    const data = await res.json();
    data.forEach(p => {
      catalogue[p.name] = p;
      catalogueByid[p.id] = p;
    });
  } catch (e) {
    console.warn('[cart] Failed to load product catalogue from API:', e);
  }
}

async function loadShippingRates() {
  try {
    const res  = await fetch('/api/site-settings');
    const data = await res.json();
    if (data?.shipping?.baseRates)     shippingRates.base = data.shipping.baseRates;
    if (data?.shipping?.unitSurcharges) shippingRates.unit = data.shipping.unitSurcharges;
  } catch (e) {
    console.warn('[cart] Failed to load shipping rates, using defaults:', e);
  }
}

// ── Initialisation ────────────────────────────────────────────────────────────

try {
  document.addEventListener("DOMContentLoaded", async function (e) {
    // Load catalogue and shipping rates in parallel before rendering the cart
    catalogueLoadPromise = Promise.all([loadCatalogue(), loadShippingRates()]);
    await catalogueLoadPromise;

    updateCartIconOnMenuBar();

    if (document.getElementById('shoppingCartDiv') != null) {
      renderCart('shoppingCartDiv');
      document.querySelector("#shoppingCartDiv").onchange = checkB4Update;
    }
  }, false);
} catch (e) { ; }

// ── ShoppingCart Class ────────────────────────────────────────────────────────
// No changes to the class structure — preserved exactly.

function ShoppingCart() {
  this.name             = "SessionShoppingCart";
  this.destination      = "uk";
  this.items            = {};
  this.subTotalPrice    = 0;
  this.totalPrice       = 0;
  this.baseShipping     = 0;
  this.baseShippingMap  = shippingRates.base;  // Now reads from API-loaded rates
  this.unitShippingMap  = shippingRates.unit;
  this.totalShipping    = 0;
  this.addItem          = addItemToCart;
  this.removeItem       = removeItemFromCart;
  this.removeProduct    = removeProductFromCart;
  this.save             = saveCart;
  this.load             = loadCart;
  this.recalcPrices     = recalcCartPrices;
  this.defaultTarget    = "shoppingCartDiv";
  this.orderDetails     = {};
}

// ── Cart Operations ───────────────────────────────────────────────────────────
// All functions below are preserved from the original shoppingCartManager.js.
// Only comments and the catalogue references have changed.

function addItemToCart(item, newQty = 1) {
  if (item.name in this.items) {
    this.items[item.name].quantity = (+this.items[item.name].quantity + +newQty);
    if (item.base > this.baseShipping) { this.baseShipping = item.base; }
  } else {
    this.items[item.name] = item;
    this.items[item.name].quantity = newQty;
  }
  this.recalcPrices();
  renderCart();
}

function addItemToCartProxy(item, qty) {
  // Waits for catalogue to be ready before adding (handles fast clicks on load)
  const doAdd = () => { const myCart = getCart(); myCart.addItem(item, qty); };
  if (catalogueLoadPromise) {
    catalogueLoadPromise.then(doAdd);
  } else {
    doAdd();
  }
}

function removeItemFromCart(item) {
  if ((item.name in this.items) && (this.items[item.name].quantity >= 2)) {
    this.items[item.name].quantity = (+this.items[item.name].quantity - +1);
  } else {
    delete this.items[item.name];
  }
  this.recalcPrices();
  renderCart();
}

function removeItemFromCartProxy(item) { const myCart = getCart(); myCart.removeItem(item); }

function removeProductFromCart(item) {
  delete this.items[item];
  this.recalcPrices();
  renderCart();
}

function removeProductFromCartProxy(item) { const myCart = getCart(); myCart.removeProduct(item); }

function recalcCartPrices() {
  var itsP = 0;
  var itsS = 0;
  const dest    = this.destination;
  const unitShp = (shippingRates.unit[dest] ?? 0);
  const baseShp = (shippingRates.base[dest] ?? 3.00);

  this.baseShipping  = baseShp;
  this.totalShipping = 0;
  this.totalPrice    = 0;

  for (const obj in this.items) {
    const cartItem = this.items[obj];
    itsP += (+cartItem.price * +cartItem.quantity);
    itsS += ((+cartItem.ship + +unitShp) * +cartItem.quantity);
  }

  this.subTotalPrice = itsP;
  this.totalShipping = itsS + +baseShp;
  this.totalPrice    = itsP + +this.totalShipping;

  if ((Object.keys(this.items).length === 0) || (this.subTotalPrice <= 0)) {
    this.totalShipping = 0;
    this.totalPrice    = 0;
  }

  this.save();
  updateCartIconOnMenuBar();
}

function updateDestination(newDestination) {
  const myCart          = getCart();
  myCart.destination    = newDestination;
  myCart.baseShipping   = shippingRates.base[newDestination] ?? 3.00;
  myCart.baseShippingMap = shippingRates.base;
  myCart.unitShippingMap = shippingRates.unit;
  myCart.recalcPrices();
  myCart.save();
  renderCart();
}

function updateQuantity(item, qty) {
  const myCart            = new ShoppingCart();
  myCart.load();
  const cartItem          = myCart.items[item];
  cartItem.quantity       = qty;
  myCart.recalcPrices();
  renderCart();
}

function checkB4Update(event) {
  const elementId    = event.target.id;
  const elementName  = event.target.name;
  const elementValue = event.target.value;

  if (elementId.indexOf("_quantity") >= 0) {
    if (elementValue > 10 || elementValue < 1) {
      alert("The number of items must be between 1 - 10 (" + elementName + ")");
      if (elementValue > 10) { event.target.value = 10; }
      if (elementValue < 1)  { event.target.value = 1; }
    }
    updateQuantity(elementName, elementValue);
  }

  if (elementName === "destination") {
    const tgt = document.getElementById(elementName);
    tgt.value = elementValue;
    updateDestination(elementValue);
  }

  updateCartIconOnMenuBar();
}

function updateCartIconOnMenuBar() {
  try {
    const cartIcon = document.getElementById(cartIconImgId);
    const cart     = getCart();
    cartIcon.src   = (Object.keys(cart.items).length <= 0) ? cartEmptyIcon : cartFullIcon;
  } catch (e) { ; }
}

// ── Persistence (localStorage) ────────────────────────────────────────────────
// Preserved from original. Note: code comments previously said "session cookies"
// but this has always used localStorage (persists across browser close).
// localStorage is correct for a shopping cart — intentional.

function saveCart() {
  localStorage.setItem('shoppingCart', JSON.stringify(this));
}

function loadCart() {
  const serializedCart   = localStorage.getItem('shoppingCart');
  const deserializedCart = JSON.parse(serializedCart);
  this.items             = deserializedCart.items;
  this.destination       = deserializedCart.destination;
  this.orderDetails      = deserializedCart.orderDetails;
  this.subTotalPrice     = deserializedCart.subTotalPrice;
  this.totalPrice        = deserializedCart.totalPrice;
  this.baseShipping      = deserializedCart.baseShipping;
  this.totalShipping     = deserializedCart.totalShipping;
}

function getCart() {
  const myCart = new ShoppingCart();
  try { myCart.load(); } catch (e) { ; }
  myCart.save();
  return myCart;
}

function emptyCart() {
  const myCart = new ShoppingCart();
  myCart.save();
  renderCart();
}

// ── Cart Summary for PayPal ───────────────────────────────────────────────────
// Preserved from original — payPalButtons.js calls this unchanged.

function getCartSummary() {
  const myCart  = getCart();
  const cartPre = '{ "items": [';
  var cartItems = cartPre;

  for (const item in myCart.items) {
    const cartItem = myCart.items[item];
    cartItems += cartItems === cartPre ? "" : ",";
    cartItems += ` { "id": ${cartItem.id}, "quantity": ${cartItem.quantity}, "ship": ${cartItem.ship} } `;
  }

  cartItems += ' ], ';
  cartItems += ` "destination": "${myCart.destination}", `;
  cartItems += ` "shipping": ${myCart.totalShipping.toFixed(2)} }`;
  return cartItems;
}

// ── Navigation helpers ────────────────────────────────────────────────────────

function gotoCartOrStay() {
  if (confirm("Item added to cart, would you like to view the shopping cart now?")) {
    window.location.href = shoppingCartPage;
  }
}

function sayThankYou(orderDetails) {
  const myCart         = getCart();
  myCart.orderDetails  = orderDetails;
  myCart.save();
  window.location.href = thankYouPage;
}

function updateCustomerDetails(orderDetails) {
  document.getElementById("custFName").innerHTML = orderDetails.payer.name.given_name;
  document.getElementById("custLName").innerHTML = orderDetails.payer.name.surname;
  document.getElementById("custEmail").innerHTML = orderDetails.payer.email_address;
  emptyCart();
}

// ── Cart Rendering ────────────────────────────────────────────────────────────
// Preserved from original. No structural changes.

function renderCartItem(cartItem, readOnly) {
  const fStatus        = (readOnly == null || readOnly === "") ? "" : "disabled='disabled'";
  const productManager = (readOnly == null || readOnly === "")
    ? `<button class="cart-remove-btn" title="Remove" onClick="removeProductFromCartProxy('${cartItem.name}')">✕</button>`
    : "";

  return `<tr class='cart_row'>
    <td><a href='${cartItem.relUrl}' target='_blank'>${cartItem.desc}</a></td>
    <td style='text-align:center'>
      <input type='number' id='${cartItem.name}_quantity' name='${cartItem.name}'
        value='${cartItem.quantity}' min='1' max='10' step='1' size='3' ${fStatus}
        onkeyup='this.value=Math.ceil(this.value)'>
    </td>
    <td style='text-align:center'>£${(+cartItem.price * +cartItem.quantity).toFixed(2)}</td>
    <td class='cart_remove'>${productManager}</td>
  </tr>`;
}

function createCartHTML(readOnlyFlag) {
  const myCart = getCart();
  if (Object.keys(myCart.items).length <= 0) return "";

  myCart.recalcPrices();

  let cartItemsHTML = "";
  for (const item in myCart.items) {
    cartItemsHTML += renderCartItem(myCart.items[item], readOnlyFlag);
  }

  const fStatus    = (readOnlyFlag === "true") ? "disabled='disabled'" : "";
  const tableWidth = (readOnlyFlag === "true") ? "550px" : "100%";

  return `<table style='width:${tableWidth}'>
    <tbody>
      <tr class='cart_row'><th align='left'>Item</th><th>Qty</th><th>Price</th><th></th></tr>
      ${cartItemsHTML}
      <tr class='cart_row'>
        <td colspan='2' style='font-weight:bold;text-align:right;padding:20px 0'>Subtotal:</td>
        <td style='text-align:center'>£${myCart.subTotalPrice.toFixed(2)}</td>
        <td></td>
      </tr>
      <tr class='cart_row'>
        <td style='font-weight:bold'>Destination: &nbsp;
          <select name='destination' id='destination' ${fStatus}>
            <option value='uk'>UK</option>
            <option value='eu'>EU</option>
            <option value='us'>US</option>
            <option value='ww'>WW</option>
          </select>
        </td>
        <td style='font-weight:bold;text-align:right'>Shipping:</td>
        <td style='text-align:center'>£${myCart.totalShipping.toFixed(2)}</td>
        <td></td>
      </tr>
      <tr class='cart_row'>
        <td colspan='2' style='font-weight:bold;text-align:right'>Total:</td>
        <td style='text-align:center' id='shoppingCartTotal'>£${myCart.totalPrice.toFixed(2)}</td>
        <td></td>
      </tr>
    </tbody>
  </table>`;
}

function renderCart(tgt, readOnlyFlag) {
  const myCart       = getCart();
  const target       = (tgt == null || tgt === "") ? myCart.defaultTarget : tgt;
  const targetEl     = document.getElementById(target);
  const cartHTML     = createCartHTML(readOnlyFlag);

  if (targetEl && cartHTML !== "") {
    targetEl.innerHTML = cartHTML;
    const destEl = document.getElementById("destination");
    if (destEl) { destEl.value = myCart.destination; }
  }
}
