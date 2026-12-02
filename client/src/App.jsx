
import UPIPayment from "./UPIPayment";
import { useEffect, useMemo, useState } from "react";
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  Menu,
  X,
  Package,
} from "lucide-react";
import API from "./api";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Checkout states
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const [order, setOrder] = useState(null);
  const [orderError, setOrderError] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);

  // UTR states
  const [utrNumber, setUtrNumber] = useState("");
  const [utrMessage, setUtrMessage] = useState("");
  const [utrLoading, setUtrLoading] = useState(false);

  // Load products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await API.get("/products");
        setProducts(response.data);
      } catch (err) {
        setError("Unable to load products. Please check your backend.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Categories
  const categories = useMemo(
    () => [
      "All",
      ...new Set(products.map((p) => p.category).filter(Boolean)),
    ],
    [products]
  );

  // Search and filter products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      (product.brand || "").toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || product.category === category;

    return (
      matchesSearch &&
      matchesCategory &&
      product.isActive !== false
    );
  });

  // Add to cart
  const addToCart = (product) => {
    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item._id === product._id
      );

      if (existing) {
        if (existing.quantity >= product.stock) return currentCart;

        return currentCart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      if (product.stock <= 0) return currentCart;

      return [...currentCart, { ...product, quantity: 1 }];
    });
  };

  // Change quantity
  const changeQuantity = (id, amount) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item._id !== id) return item;

          return {
            ...item,
            quantity: Math.min(
              item.stock,
              item.quantity + amount
            ),
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  // Remove from cart
  const removeFromCart = (id) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item._id !== id)
    );
  };

  // Cart calculations
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Format price
  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);

  // Create order
  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      setOrderError("Your cart is empty.");
      return;
    }

    setOrderError("");
    setOrderLoading(true);

    try {
      const response = await API.post("/orders", {
        customer,
        items: cart.map((item) => ({
          productId: item._id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
      });

      setOrder(response.data.order);
    } catch (error) {
      setOrderError(
        error.response?.data?.message ||
          "Unable to place order. Please try again."
      );
    } finally {
      setOrderLoading(false);
    }
  };

  // Submit UTR
  const handleSubmitUTR = async (e) => {
    e.preventDefault();

    if (!order) return;

    const cleanUtr = utrNumber.trim();

    if (!/^[a-zA-Z0-9]{8,30}$/.test(cleanUtr)) {
      setUtrMessage(
        "Please enter a valid reference number (8-30 letters or numbers)."
      );
      return;
    }

    setUtrMessage("");
    setUtrLoading(true);

    try {
      const response = await API.post(
        `/orders/${order.orderId}/utr`,
        { utrNumber: cleanUtr }
      );

      setOrder(response.data.order);
      setUtrMessage(response.data.message);
      setUtrNumber("");
    } catch (error) {
      setUtrMessage(
        error.response?.data?.message ||
          "Unable to submit transaction reference."
      );
    } finally {
      setUtrLoading(false);
    }
  };

  // Open checkout
  const openCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
    setOrder(null);
    setOrderError("");
    setUtrNumber("");
    setUtrMessage("");
  };

  // Close checkout
  const closeCheckout = () => {
    setCheckoutOpen(false);
  };

  return (
    <div className="store">
      <div className="announcement">
        GOODLUCK SHOEMART — STEP INTO YOUR STYLE
      </div>

      {/* Navigation */}
      <header className="navbar">
        <a className="brand-logo" href="#">
          GOODLUCK<span>.</span>
          <small>SHOEMART</small>
        </a>

        <nav className={menuOpen ? "nav-links show" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#products" onClick={() => setMenuOpen(false)}>
            Shop
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            About
          </a>
        </nav>

        <div className="nav-actions">
          <button
            className="icon-button menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <button
            className="cart-button"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={20} />
            <span>Cart</span>
            <b>{cartCount}</b>
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <p className="eyebrow">FIND YOUR PERFECT FIT</p>

            <h1>
              EVERY STEP.
              <br />
              <span>YOUR STYLE.</span>
            </h1>

            <p className="hero-description">
              Discover footwear that brings together comfort,
              confidence and everyday style.
            </p>

            <a href="#products" className="shop-button">
              EXPLORE COLLECTION <span>→</span>
            </a>
          </div>

          <div className="hero-decoration">
            <span>G</span>
            <p>WALK WITH CONFIDENCE</p>
          </div>
        </section>

        {/* Benefits */}
        <section className="benefits">
          <div>
            <Package />
            <span>Quality Footwear</span>
          </div>

          <div>
            <ShoppingBag />
            <span>Easy Shopping</span>
          </div>

          <div>
            <span className="benefit-symbol">₹</span>
            <span>Secure UPI Payment</span>
          </div>
        </section>

        {/* Products */}
        <section className="products-section" id="products">
          <div className="section-heading">
            <div>
              <p className="eyebrow">OUR COLLECTION</p>
              <h2>Find Your Pair</h2>
            </div>

            <p>Footwear for every journey.</p>
          </div>

          <div className="shop-toolbar">
            <div className="search-box">
              <Search size={19} />

              <input
                type="search"
                placeholder="Search shoes or brands..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="category-list">
              {categories.map((item) => (
                <button
                  key={item}
                  className={
                    category === item
                      ? "category active"
                      : "category"
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <p className="message">Loading products...</p>
          )}

          {!loading && error && (
            <p className="message error">{error}</p>
          )}

          {!loading &&
            !error &&
            filteredProducts.length === 0 && (
              <div className="empty-products">
                <ShoppingBag size={40} />
                <h3>No products found</h3>
                <p>
                  Products added by the admin will appear here.
                </p>
              </div>
            )}

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product._id}>
                <div className="product-image">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                    />
                  ) : (
                    <div className="image-placeholder">
                      <ShoppingBag size={48} />
                      <span>GOODLUCK</span>
                    </div>
                  )}

                  {product.stock <= 0 && (
                    <span className="stock-label">
                      SOLD OUT
                    </span>
                  )}
                </div>

                <div className="product-info">
                  <p className="product-brand">
                    {product.brand || product.category}
                  </p>

                  <h3>{product.name}</h3>

                  <div className="product-bottom">
                    <strong>
                      {formatPrice(product.price)}
                    </strong>

                    <button
                      className="add-button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0}
                    >
                      <Plus size={17} />
                      {product.stock <= 0
                        ? "Unavailable"
                        : "Add"}
                    </button>
                  </div>

                  <p className="stock-text">
                    {product.stock > 0
                      ? `${product.stock} available`
                      : "Currently unavailable"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* About */}
        <section className="about-section" id="about">
          <p className="eyebrow">ABOUT GOODLUCK</p>
          <h2>Make Every Step Count.</h2>
          <p>
            Your destination for footwear that combines style,
            comfort and confidence.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer">
        <a className="brand-logo" href="#">
          GOODLUCK<span>.</span>
          <small>SHOEMART</small>
        </a>

        <p>
          © {new Date().getFullYear()} Goodluck Shoemart.
          All rights reserved.
        </p>
      </footer>

      {/* Shopping Cart */}
      {cartOpen && (
        <div
          className="cart-overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cart-header">
              <h2>Your Shopping Cart ({cartCount})</h2>

              <button
                className="icon-button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                <X />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <ShoppingBag size={42} />
                <h3>Your cart is empty</h3>
                <p>Find something you love.</p>

                <button
                  className="shop-button"
                  onClick={() => setCartOpen(false)}
                >
                  CONTINUE SHOPPING
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item._id}>
                      <div className="cart-item-image">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                          />
                        ) : (
                          <ShoppingBag />
                        )}
                      </div>

                      <div className="cart-item-details">
                        <h3>{item.name}</h3>

                        <strong>
                          {formatPrice(item.price)}
                        </strong>

                        <div className="quantity-controls">
                          <button
                            onClick={() =>
                              changeQuantity(item._id, -1)
                            }
                          >
                            <Minus size={14} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            disabled={item.quantity >= item.stock}
                            onClick={() =>
                              changeQuantity(item._id, 1)
                            }
                          >
                            <Plus size={14} />
                          </button>

                          <button
                            className="remove-button"
                            onClick={() =>
                              removeFromCart(item._id)
                            }
                            aria-label="Remove item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>{formatPrice(cartTotal)}</strong>
                  </div>

                  <p>
                    Shipping charges will be calculated at checkout.
                  </p>

                  <button
                    className="checkout-button"
                    onClick={openCheckout}
                  >
                    PROCEED TO CHECKOUT
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Customer Checkout and UPI Payment */}
      {checkoutOpen && (
        <div
          className="cart-overlay"
          onClick={closeCheckout}
        >
          <div
            className="cart-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cart-header">
              <h2>
                {order ? "Complete Payment" : "Customer Details"}
              </h2>

              <button
                className="icon-button"
                onClick={closeCheckout}
                aria-label="Close checkout"
              >
                <X />
              </button>
            </div>

            {!order ? (
              <form onSubmit={handlePlaceOrder}>
                <input
                  type="text"
                  placeholder="Customer Name"
                  required
                  value={customer.name}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      name: e.target.value,
                    })
                  }
                />

                <input
                  type="tel"
                  placeholder="10-digit Phone Number"
                  required
                  pattern="[0-9]{10}"
                  value={customer.phone}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      phone: e.target.value,
                    })
                  }
                />

                <textarea
                  placeholder="Delivery Address"
                  required
                  value={customer.address}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      address: e.target.value,
                    })
                  }
                />

                <h3>Order Total: {formatPrice(cartTotal)}</h3>

                {orderError && (
                  <p className="message error">
                    {orderError}
                  </p>
                )}

                <button
                  type="submit"
                  className="checkout-button"
                  disabled={orderLoading}
                >
                  {orderLoading
                    ? "PLACING ORDER..."
                    : "PLACE ORDER"}
                </button>
              </form>
            ) : (
              <div className="payment-content">
                <h3>Order ID: {order.orderId}</h3>

                <h3>
                  Total: {formatPrice(order.totalAmount)}
                </h3>

                <UPIPayment
                  amount={order.totalAmount}
                  orderId={order.orderId}
                />

                {/* UTR Submission */}
                {order.utrNumber ? (
                  <div className="utr-success">
                    <h3>Transaction Reference Submitted</h3>

                    <p>
                      Reference Number:{" "}
                      <strong>{order.utrNumber}</strong>
                    </p>

                    <p>
                      Your payment is awaiting admin verification.
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitUTR}
                    className="utr-form"
                  >
                    <h3>Submit UPI Transaction Reference</h3>

                    <p>
                      After completing your payment, enter the UTR
                      or transaction reference number shown in
                      your UPI app.
                    </p>

                    <input
                      type="text"
                      placeholder="Enter UTR / Reference Number"
                      required
                      minLength={8}
                      maxLength={30}
                      value={utrNumber}
                      onChange={(e) =>
                        setUtrNumber(e.target.value)
                      }
                    />

                    {utrMessage && (
                      <p className="message error">
                        {utrMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="checkout-button"
                      disabled={utrLoading}
                    >
                      {utrLoading
                        ? "SUBMITTING..."
                        : "SUBMIT TRANSACTION REFERENCE"}
                    </button>
                  </form>
                )}

                <p className="payment-note">
                  A submitted reference number is not proof of
                  payment. The admin will verify the actual
                  transaction before marking your order as paid.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
