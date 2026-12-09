import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";
const AUTH_KEY = "studentmart-auth";
const CART_KEY = "studentmart-cart";
const formatPrice = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

function readAuth() {
  try {
    const stored = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    return stored?.token && stored?.user ? stored : null;
  } catch (error) {
    console.error("Could not read the saved StudentMart session:", error);
    return null;
  }
}

function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    console.error("Could not read the saved StudentMart cart:", error);
    return [];
  }
}

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const auth = readAuth();
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "The request could not be completed.");
  return data;
}

const categories = [
  { name: "Study", emoji: "📚", color: "#e4edff" },
  { name: "Tech", emoji: "💻", color: "#eee7ff" },
  { name: "Fashion", emoji: "👕", color: "#ffe6ef" },
  { name: "Essentials", emoji: "🎒", color: "#dcf2eb" },
];

function LoginPage({ role }) {
  const isAdmin = role === "admin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to sign in. Check your details and try again.");
        return;
      }

      localStorage.setItem(AUTH_KEY, JSON.stringify({ token: data.token, user: data.user }));
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = isAdmin ? "/admin" : next === "checkout" ? "/?next=checkout" : "/";
    } catch (error) {
      console.error("Login request failed:", error);
      setMessage("Can't connect to StudentMart right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={`login-page ${isAdmin ? "admin-login" : "student-login"}`}>
      <a className="login-back" href="/">← Back to StudentMart</a>
      <div className="login-layout">
        <section className="login-showcase">
          <a className="brand login-brand" href="/">
            <span className="brand-mark">S</span>
            <span>Student<span>Mart</span></span>
          </a>
          <div className="login-showcase-copy">
            <span className="login-kicker">{isAdmin ? "ADMIN PORTAL" : "YOUR CAMPUS, YOUR CART"}</span>
            <h1>{isAdmin ? <>Run your store.<br /><em>Make it matter.</em></> : <>Campus life,<br /><em>made easier.</em></>}</h1>
            <p>{isAdmin ? "Manage the StudentMart experience with secure access to your store tools." : "Sign in to find your campus essentials, student deals, and everything in between."}</p>
            <div className="login-points">
              <span><b>✓</b>{isAdmin ? "Store management access" : "Student-only prices"}</span>
              <span><b>✓</b>{isAdmin ? "Secure admin sign-in" : "Quick and easy checkout"}</span>
              <span><b>✓</b>{isAdmin ? "One place to manage it all" : "Made for campus life"}</span>
            </div>
          </div>
          <span className="login-decoration">{isAdmin ? "✳" : "🎓"}</span>
        </section>

        <section className="login-form-side">
          <div className="login-card">
            <div className="login-card-icon">{isAdmin ? "⚙" : "🎓"}</div>
            <span className="login-kicker">{isAdmin ? "STAFF ACCESS" : "STUDENT ACCESS"}</span>
            <h2>{isAdmin ? "Admin sign in" : "Welcome back"}</h2>
            <p className="login-description">{isAdmin ? "Enter your administrator credentials to continue." : "Sign in with your student account to continue shopping."}</p>

            {isAdmin && (
              <div className="login-role-switch" aria-label="Choose account type">
                <a className="selected" href="/login/admin">Admin</a>
                <a href="/login/student">Student</a>
              </div>
            )}

            {message && <div className={message.startsWith("Welcome back") ? "login-message success" : "login-message error"} role="status">{message}</div>}

            <form onSubmit={handleSubmit}>
              <label htmlFor="login-email">Email address</label>
              <input id="login-email" type="email" autoComplete="username" placeholder={isAdmin ? "admin@gmail.com" : "you@college.edu"} value={email} onChange={(event) => setEmail(event.target.value)} required />
              <div className="login-password-label">
                <label htmlFor="login-password">Password</label>
                <button type="button" onClick={() => setMessage("For password help, please contact StudentMart support.")}>Forgot password?</button>
              </div>
              <input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="login-submit" type="submit" disabled={loading}>{loading ? "Signing in..." : isAdmin ? "Sign in to admin" : "Sign in to StudentMart"} <span>→</span></button>
            </form>

            {isAdmin && <p className="login-switch-note">Shopping with us? <a href="/login/student">Student sign in</a></p>}
            {!isAdmin && <p className="login-register-note">New to StudentMart? <a href="/register/student">Create a student account</a></p>}
          </div>
          <span className="login-footer-note">© 2026 StudentMart · {isAdmin ? "Authorized staff only" : "Made for students"}</span>
        </section>
      </div>
    </main>
  );
}

function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (name.trim().length < 3) {
      setMessage("Please enter your full name (at least 3 characters).");
      return;
    }
    if (password.length < 6) {
      setMessage("Your password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Your passwords don't match. Please check and try again.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "We couldn't create your account. Please try again.");
        return;
      }

      setRegistered(true);
    } catch (error) {
      console.error("Registration request failed:", error);
      setMessage("Can't connect to StudentMart right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page student-login">
      <a className="login-back" href="/">← Back to StudentMart</a>
      <div className="login-layout">
        <section className="login-showcase">
          <a className="brand login-brand" href="/">
            <span className="brand-mark">S</span>
            <span>Student<span>Mart</span></span>
          </a>
          <div className="login-showcase-copy">
            <span className="login-kicker">STUDENT ACCESS</span>
            <h1>Good finds.<br /><em>Better student prices.</em></h1>
            <p>Create your free account and make campus shopping a little easier.</p>
            <div className="login-points">
              <span><b>✓</b>Student-only prices</span>
              <span><b>✓</b>Quick and easy checkout</span>
              <span><b>✓</b>Made for campus life</span>
            </div>
          </div>
          <span className="login-decoration">🎓</span>
        </section>

        <section className="login-form-side">
          <div className="login-card">
            <div className="login-card-icon">✦</div>
            <span className="login-kicker">JOIN STUDENTMART</span>
            <h2>{registered ? "You're on the list!" : "Create your account"}</h2>
            <p className="login-description">
              {registered
                ? "Your student account is ready. Sign in to get started."
                : "A few details and you're ready to shop."}
            </p>

            {registered ? (
              <div className="registration-success">
                <span>✓</span>
                <p>Account created for <strong>{email}</strong></p>
                <a className="login-submit registration-continue" href="/login/student">Continue to student sign in <span>→</span></a>
              </div>
            ) : (
              <>
                {message && <div className="login-message error" role="alert">{message}</div>}
                <form onSubmit={handleSubmit}>
                  <label htmlFor="register-name">Full name</label>
                  <input id="register-name" type="text" autoComplete="name" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} required />
                  <label htmlFor="register-email">Email address</label>
                  <input id="register-email" type="email" autoComplete="email" placeholder="you@college.edu" value={email} onChange={(event) => setEmail(event.target.value)} required />
                  <label htmlFor="register-password">Password</label>
                  <input id="register-password" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
                  <label htmlFor="register-confirm-password">Confirm password</label>
                  <input id="register-confirm-password" type="password" autoComplete="new-password" placeholder="Enter your password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} required />
                  <button className="login-submit" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create student account"} <span>→</span></button>
                </form>
                <p className="login-switch-note">Already have an account? <a href="/login/student">Student sign in</a></p>
              </>
            )}
          </div>
          <span className="login-footer-note">© 2026 StudentMart · Made for students</span>
        </section>
      </div>
    </main>
  );
}

function Storefront() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [productError, setProductError] = useState("");
  const [cart, setCart] = useState(readCart);
  const [wishlist, setWishlist] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(new URLSearchParams(window.location.search).get("next") === "checkout");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [auth, setAuth] = useState(readAuth);
  const [address, setAddress] = useState({
    fullName: auth?.user?.name || "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    apiRequest("/api/products")
      .then(({ products: catalog }) => setProducts(catalog))
      .catch((error) => setProductError(error.message));
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesSearch = product.name.toLowerCase().includes(query.toLowerCase().trim());
      return matchesCategory && matchesSearch;
    });
  }, [category, products, query]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const shipping = cartTotal >= 999 ? 0 : cartTotal ? 49 : 0;
  const availableCategories = categories.map((item) => ({
    ...item,
    count: products.filter((product) => product.category === item.name).length,
  }));

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item._id === product._id);
      if (existing) {
        return current.map((item) => item._id === product._id
          ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) }
          : item);
      }
      return [...current, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, amount) => {
    setCart((current) =>
      current
        .map((item) => item._id === id
          ? { ...item, quantity: Math.min(item.quantity + amount, item.stock) }
          : item)
        .filter((item) => item.quantity > 0)
    );
  };

  const toggleWishlist = (id) => {
    setWishlist((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  const openCheckout = () => {
    setCartOpen(false);
    if (!auth?.token) {
      window.location.href = "/login/student?next=checkout";
      return;
    }
    setCheckoutError("");
    setCheckoutOpen(true);
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setCheckoutLoading(true);
    setCheckoutError("");
    try {
      const { order } = await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          items: cart.map((item) => ({ productId: item._id, quantity: item.quantity })),
          shippingAddress: address,
          paymentMethod: "cod",
        }),
      });
      setOrderPlaced(order);
      setCheckoutOpen(false);
      setCart([]);
      setProducts((current) => current.map((product) => {
        const ordered = order.items.find((item) => item.productId === product._id);
        return ordered ? { ...product, stock: product.stock - ordered.quantity } : product;
      }));
    } catch (error) {
      setCheckoutError(error.message);
      if (error.message.includes("session") || error.message.includes("sign in")) {
        localStorage.removeItem(AUTH_KEY);
        setAuth(null);
      }
    } finally {
      setCheckoutLoading(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem(AUTH_KEY);
    setAuth(null);
  };

  return (
    <div className="store">
      <div className="announcement">
        <span>🎓 Student-only prices</span>
        <span>Free delivery on orders above ₹999</span>
        <span>Cash on delivery available</span>
      </div>

      <header className="header">
        <button className="menu-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">☰</button>
        <a className="brand" href="/">
          <span className="brand-mark">S</span>
          <span>Student<span>Mart</span></span>
        </a>

        <nav className={mobileOpen ? "nav open" : "nav"}>
          <button className="active" onClick={() => setMobileOpen(false)}>Home</button>
          <button onClick={() => { setCategory("All"); scrollToProducts(); setMobileOpen(false); }}>Shop</button>
          <button onClick={() => { setCategory("Study"); scrollToProducts(); setMobileOpen(false); }}>Study</button>
          <button onClick={() => { setCategory("Tech"); scrollToProducts(); setMobileOpen(false); }}>Tech</button>
          <button onClick={() => { setCategory("Fashion"); scrollToProducts(); setMobileOpen(false); }}>Fashion</button>
        </nav>

        <div className="header-actions">
          <div className="search-box">
            <span>⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" />
          </div>
          {auth?.user?.role === "student" && <a className="orders-link" href="/orders">My orders</a>}
          {auth?.user?.role === "admin" && <a className="orders-link" href="/admin">Admin</a>}
          <button className="icon-button" aria-label="Wishlist" onClick={() => setCategory("All")}>
            <span>♡</span>
            {wishlist.length > 0 && <b>{wishlist.length}</b>}
          </button>
          <button className="icon-button" aria-label="Shopping cart" onClick={() => setCartOpen(true)}>
            <span>🛒</span>
            {cartCount > 0 && <b>{cartCount}</b>}
          </button>
          {!auth && <a className="admin-portal-link" href="/login/admin">Admin portal</a>}
          {auth ? <button className="header-login" onClick={signOut}>Sign out</button> : <a className="header-login" href="/login/student">Sign in</a>}
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span>✦</span> MADE FOR CAMPUS LIFE</div>
            <h1>Everything you need.<br /><em>One smart cart.</em></h1>
            <p>From morning lectures to late-night study sessions — find student essentials at prices that make sense.</p>
            <div className="hero-buttons">
              <button className="primary" onClick={scrollToProducts}>Shop the collection <span>→</span></button>
              <button className="secondary" onClick={() => { setCategory("Study"); scrollToProducts(); }}>Explore deals</button>
            </div>
            <div className="trust-row">
              <div><strong>10k+</strong><span>Happy students</span></div>
              <div><strong>4.8★</strong><span>Average rating</span></div>
              <div><strong>24h</strong><span>Fast dispatch</span></div>
            </div>
          </div>
          <div className="hero-art" aria-label="Student essentials">
            <div className="hero-badge"><span>UP TO</span><strong>30%</strong><span>OFF</span></div>
            <div className="art-circle"></div>
            <div className="floating-card card-backpack"><span>🎒</span><b>Campus ready</b></div>
            <div className="floating-card card-lamp"><span>💡</span><b>Study smart</b></div>
            <div className="floating-card card-headphones"><span>🎧</span><b>Stay focused</b></div>
            <div className="hero-product">🎒</div>
          </div>
        </section>

        <section className="categories" aria-label="Product categories">
          {availableCategories.map((item) => (
            <button key={item.name} className="category-card" onClick={() => { setCategory(item.name); scrollToProducts(); }}>
              <span className="category-icon" style={{ background: item.color }}>{item.emoji}</span>
              <div><strong>{item.name}</strong><span>{item.count} products</span></div>
              <b>→</b>
            </button>
          ))}
        </section>

        <section className="products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="section-kicker">IN STOCK & READY</span>
              <h2>{category === "All" ? "Popular picks for students" : `${category} essentials`}</h2>
            </div>
            <button className="view-all" onClick={() => setCategory("All")}>View all <span>→</span></button>
          </div>

          {productError && <div className="store-message error">{productError} <button onClick={() => window.location.reload()}>Retry</button></div>}
          {!productError && products.length === 0 && <div className="empty-results"><span>⏳</span><h3>Loading the campus shop...</h3></div>}
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product._id}>
                <div className="product-image" style={{ background: product.color }}>
                  {product.badge && <span className="product-badge">{product.badge}</span>}
                  <button className={wishlist.includes(product._id) ? "heart liked" : "heart"} onClick={() => toggleWishlist(product._id)} aria-label="Add to wishlist">
                    {wishlist.includes(product._id) ? "♥" : "♡"}
                  </button>
                  <span className="product-emoji">{product.emoji}</span>
                  {product.stock === 0 && <span className="stock-tag">Sold out</span>}
                </div>
                <div className="product-info">
                  <div className="rating"><span>★</span> {product.rating.toFixed(1)}</div>
                  <span className="product-category">{product.category}</span>
                  <h3>{product.name}</h3>
                  <div className="price-row">
                    <strong>{formatPrice(product.price)}</strong>
                    {product.oldPrice > product.price && <del>{formatPrice(product.oldPrice)}</del>}
                  </div>
                  <span className="stock-copy">{product.stock > 0 ? `${product.stock} in stock` : "Currently unavailable"}</span>
                  <button className="add-button" onClick={() => addToCart(product)} disabled={product.stock < 1}>{product.stock < 1 ? "Sold out" : "Add to cart"} <span>+</span></button>
                </div>
              </article>
            ))}
          </div>
          {!productError && products.length > 0 && filteredProducts.length === 0 && (
            <div className="empty-results">
              <span>🔎</span>
              <h3>No products found</h3>
              <p>Try a different search or category.</p>
              <button onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button>
            </div>
          )}
        </section>

        <section className="benefits">
          <div><span>🚚</span><div><strong>Free campus delivery</strong><p>On orders over ₹999</p></div></div>
          <div><span>↩</span><div><strong>Easy 7-day returns</strong><p>Contact support to start a return</p></div></div>
          <div><span>🎓</span><div><strong>Verified student prices</strong><p>Exclusive campus deals</p></div></div>
          <div><span>🔒</span><div><strong>Cash on delivery</strong><p>Pay when your order arrives</p></div></div>
        </section>
      </main>

      <footer>
        <div className="footer-brand">
          <a className="brand" href="/"><span className="brand-mark">S</span><span>Student<span>Mart</span></span></a>
          <p>Campus essentials, made affordable.</p>
        </div>
        <div className="footer-links"><strong>Shop</strong><button onClick={() => { setCategory("Study"); scrollToProducts(); }}>Study</button><button onClick={() => { setCategory("Tech"); scrollToProducts(); }}>Tech</button><button onClick={() => { setCategory("Fashion"); scrollToProducts(); }}>Fashion</button></div>
        <div className="footer-links"><strong>Orders</strong><a href="/orders">Track my orders</a><a href="/login/admin">Admin portal</a></div>
        <div className="newsletter">
          <strong>Get student deals</strong>
          <p>Fresh offers delivered to your inbox.</p>
          <form onSubmit={(event) => event.preventDefault()}><input type="email" placeholder="Your email address" aria-label="Your email address" /><button>Subscribe</button></form>
        </div>
      </footer>

      {cartOpen && <button className="cart-overlay" onClick={() => setCartOpen(false)} aria-label="Close cart"></button>}
      <aside className={cartOpen ? "cart-drawer open" : "cart-drawer"}>
        <div className="cart-head"><div><span>Your cart</span><strong>{cartCount} items</strong></div><button onClick={() => setCartOpen(false)}>×</button></div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="empty-cart"><span>🛒</span><h3>Your cart is empty</h3><p>Add something useful for campus.</p><button onClick={() => setCartOpen(false)}>Continue shopping</button></div>
          ) : cart.map((item) => (
            <div className="cart-item" key={item._id}>
              <span className="cart-emoji" style={{ background: item.color }}>{item.emoji}</span>
              <div className="cart-item-info"><strong>{item.name}</strong><span>{formatPrice(item.price)}</span><div className="quantity"><button onClick={() => changeQuantity(item._id, -1)} aria-label={`Remove one ${item.name}`}>−</button><b>{item.quantity}</b><button onClick={() => changeQuantity(item._id, 1)} disabled={item.quantity >= item.stock} aria-label={`Add one ${item.name}`}>+</button></div></div>
            </div>
          ))}
        </div>
        {cart.length > 0 && <div className="cart-footer"><div><span>Subtotal</span><strong>{formatPrice(cartTotal)}</strong></div><div><span>Delivery</span><strong>{shipping ? formatPrice(shipping) : "Free"}</strong></div><button onClick={openCheckout}>Proceed to checkout <span>→</span></button></div>}
      </aside>

      {checkoutOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}>
          <section className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <div className="checkout-heading"><div><span className="section-kicker">SECURE CHECKOUT</span><h2 id="checkout-title">Delivery details</h2></div><button onClick={() => setCheckoutOpen(false)} aria-label="Close checkout">×</button></div>
            {cart.length === 0 ? <div className="empty-cart"><span>🛒</span><h3>Your cart is empty</h3><button onClick={() => setCheckoutOpen(false)}>Back to shop</button></div> : (
              <form className="checkout-form" onSubmit={placeOrder}>
                <label>Full name<input required value={address.fullName} onChange={(event) => setAddress({ ...address, fullName: event.target.value })} autoComplete="name" /></label>
                <label>Phone number<input required pattern="(?:\\+91[\\s-]?)?[6-9][0-9]{9}" title="Enter a valid 10-digit Indian phone number" value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} autoComplete="tel" /></label>
                <label className="checkout-wide">Delivery address<input required value={address.addressLine} onChange={(event) => setAddress({ ...address, addressLine: event.target.value })} autoComplete="street-address" /></label>
                <label>City<input required value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} autoComplete="address-level2" /></label>
                <label>State<input required value={address.state} onChange={(event) => setAddress({ ...address, state: event.target.value })} autoComplete="address-level1" /></label>
                <label>PIN code<input required pattern="[0-9]{6}" title="Enter a 6-digit PIN code" value={address.pincode} onChange={(event) => setAddress({ ...address, pincode: event.target.value })} autoComplete="postal-code" /></label>
                <div className="payment-choice checkout-wide"><span>Payment method</span><strong>💵 Cash on delivery</strong><small>Pay in cash when your order arrives.</small></div>
                <div className="checkout-total checkout-wide"><span>{cartCount} items · delivery {shipping ? formatPrice(shipping) : "free"}</span><strong>{formatPrice(cartTotal + shipping)}</strong></div>
                {checkoutError && <div className="login-message error checkout-wide" role="alert">{checkoutError}</div>}
                <button className="login-submit checkout-submit checkout-wide" type="submit" disabled={checkoutLoading}>{checkoutLoading ? "Confirming your order..." : `Confirm order · ${formatPrice(cartTotal + shipping)}`} <span>→</span></button>
              </form>
            )}
          </section>
        </div>
      )}

      {orderPlaced && (
        <div className="modal-backdrop">
          <section className="order-success-modal" role="dialog" aria-modal="true">
            <span className="order-success-icon">✓</span>
            <span className="section-kicker">ORDER CONFIRMED</span>
            <h2>Thanks for your order!</h2>
            <p>Your order <strong>{orderPlaced.orderNumber}</strong> is placed. Pay {formatPrice(orderPlaced.total)} when it arrives.</p>
            <div><a className="login-submit" href="/orders">Track your order <span>→</span></a><button onClick={() => setOrderPlaced(null)}>Continue shopping</button></div>
          </section>
        </div>
      )}
    </div>
  );
}

function OrdersPage() {
  const [auth] = useState(readAuth);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return;
    apiRequest("/api/orders")
      .then(({ orders: result }) => setOrders(result))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [auth]);

  return (
    <main className="account-page">
      <header className="account-header"><a className="brand" href="/"><span className="brand-mark">S</span><span>Student<span>Mart</span></span></a><a href="/">← Continue shopping</a></header>
      <section className="account-content">
        <span className="section-kicker">YOUR ACCOUNT</span><h1>My orders</h1><p className="account-subtitle">View your purchases and delivery progress.</p>
        {!auth ? <div className="account-empty"><h2>Sign in to see your orders</h2><a className="login-submit" href="/login/student">Student sign in <span>→</span></a></div> : null}
        {loading && <p className="account-message">Loading your orders...</p>}
        {error && <div className="store-message error">{error} <a href="/login/student">Sign in again</a></div>}
        {!loading && !error && auth && orders.length === 0 && <div className="account-empty"><span>📦</span><h2>No orders yet</h2><p>Your placed orders will show up here.</p><a className="login-submit" href="/">Explore the shop <span>→</span></a></div>}
        <div className="order-list">
          {orders.map((order) => (
            <article className="order-card" key={order._id}>
              <div className="order-card-head"><div><span>ORDER</span><strong>{order.orderNumber}</strong></div><span className={`order-status ${order.status}`}>{order.status}</span></div>
              <div className="order-card-meta"><span>{new Date(order.createdAt).toLocaleDateString()}</span><span>{order.items.length} products</span><span>Cash on delivery</span></div>
              <div className="order-items-list">{order.items.map((item) => <div key={item.productId}><span>{item.name} × {item.quantity}</span><strong>{formatPrice(item.price * item.quantity)}</strong></div>)}</div>
              <div className="order-card-total"><span>Total · includes {order.shipping ? formatPrice(order.shipping) + " delivery" : "free delivery"}</span><strong>{formatPrice(order.total)}</strong></div>
              <p className="order-delivery">Delivering to {order.shippingAddress.fullName}, {order.shippingAddress.addressLine}, {order.shippingAddress.city}, {order.shippingAddress.pincode}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function AdminDashboard() {
  const [auth] = useState(readAuth);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(Boolean(auth?.user?.role === "admin"));
  const [savingProduct, setSavingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: "", category: "Study", price: "", stock: "", emoji: "📦", description: "" });

  const loadAdminData = useCallback(() => Promise.all([
    apiRequest("/api/admin/orders"),
    apiRequest("/api/admin/products"),
  ]).then(([ordersData, productsData]) => {
    setOrders(ordersData.orders);
    setProducts(productsData.products);
  }).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)), []);

  useEffect(() => {
    if (auth?.user?.role === "admin") loadAdminData();
  }, [auth?.user?.role, loadAdminData]);

  const updateOrderStatus = async (order, status) => {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/orders/${order._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setNotice(`Order ${order.orderNumber} updated to ${status}.`);
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const addProduct = async (event) => {
    event.preventDefault();
    setSavingProduct(true);
    setError("");
    setNotice("");
    try {
      const { product } = await apiRequest("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({ ...newProduct, price: Number(newProduct.price), stock: Number(newProduct.stock) }),
      });
      setProducts((current) => [product, ...current]);
      setNewProduct({ name: "", category: "Study", price: "", stock: "", emoji: "📦", description: "" });
      setNotice("Product added to the catalog.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProduct(false);
    }
  };

  const toggleProduct = async (product) => {
    try {
      const { product: updated } = await apiRequest(`/api/admin/products/${product._id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !product.active }),
      });
      setProducts((current) => current.map((item) => item._id === updated._id ? updated : item));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (!auth || auth.user.role !== "admin") {
    return <main className="account-page"><section className="account-empty"><h1>Admin sign in required</h1><p>Sign in with an authorized admin account to manage the store.</p><a className="login-submit" href="/login/admin">Admin sign in <span>→</span></a></section></main>;
  }

  return (
    <main className="account-page admin-page">
      <header className="account-header"><a className="brand" href="/"><span className="brand-mark">S</span><span>Student<span>Mart</span></span></a><div><span>Admin · {auth.user.name}</span><a href="/">Storefront →</a></div></header>
      <section className="account-content">
        <span className="section-kicker">STORE MANAGEMENT</span><h1>Admin dashboard</h1><p className="account-subtitle">Manage incoming orders and your product catalog.</p>
        {error && <div className="store-message error">{error}</div>}
        {notice && <div className="store-message success">{notice}</div>}
        {loading ? <p className="account-message">Loading store data...</p> : (
          <>
            <div className="admin-stats"><div><span>Total orders</span><strong>{orders.length}</strong></div><div><span>Awaiting fulfillment</span><strong>{orders.filter((order) => ["placed", "confirmed", "processing"].includes(order.status)).length}</strong></div><div><span>Active products</span><strong>{products.filter((product) => product.active).length}</strong></div></div>
            <section className="admin-section"><h2>All orders</h2>{orders.length === 0 ? <p className="account-message">There are no orders yet.</p> : <div className="admin-orders">{orders.map((order) => {
              const nextStatus = { placed: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered" }[order.status];
              return <article className="admin-order" key={order._id}>
                <div className="admin-order-head">
                  <div className="admin-order-main"><strong>{order.orderNumber}</strong><span>Placed {new Date(order.createdAt).toLocaleString()}</span><span>Customer: {order.userId?.name || order.shippingAddress.fullName} · {order.userId?.email || "Account unavailable"}</span></div>
                  <div className="admin-order-side"><span className={`order-status ${order.status}`}>{order.status}</span>
                    <div>{nextStatus && <button onClick={() => updateOrderStatus(order, nextStatus)}>Mark {nextStatus}</button>}{["placed", "confirmed", "processing"].includes(order.status) && <button className="danger-button" onClick={() => updateOrderStatus(order, "cancelled")}>Cancel</button>}</div>
                  </div>
                </div>
                <div className="admin-order-details">
                  <div className="admin-order-items">
                    <strong>Items</strong>
                    {order.items.map((item) => <div key={item.productId}><span>{item.name} · {item.quantity} × {formatPrice(item.price)}</span><b>{formatPrice(item.price * item.quantity)}</b></div>)}
                  </div>
                  <div className="admin-order-address">
                    <strong>Delivery details</strong>
                    <span>{order.shippingAddress.fullName} · {order.shippingAddress.phone}</span>
                    <span>{order.shippingAddress.addressLine}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}</span>
                  </div>
                  <div className="admin-order-payment">
                    <strong>Payment summary</strong>
                    <span>Subtotal <b>{formatPrice(order.subtotal)}</b></span>
                    <span>Delivery <b>{order.shipping ? formatPrice(order.shipping) : "Free"}</b></span>
                    <span>{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod} · {order.paymentStatus}</span>
                    <span className="admin-order-total">Order total <b>{formatPrice(order.total)}</b></span>
                  </div>
                </div>
              </article>;
            })}</div>}</section>
            <section className="admin-section"><h2>Product catalog</h2>
              <form className="admin-product-form" onSubmit={addProduct}>
                <label>Product name<input value={newProduct.name} onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })} required /></label>
                <label>Category<input value={newProduct.category} onChange={(event) => setNewProduct({ ...newProduct, category: event.target.value })} required /></label>
                <label>Price (₹)<input type="number" min="1" value={newProduct.price} onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })} required /></label>
                <label>Stock<input type="number" min="0" step="1" value={newProduct.stock} onChange={(event) => setNewProduct({ ...newProduct, stock: event.target.value })} required /></label>
                <label>Product icon<input value={newProduct.emoji} onChange={(event) => setNewProduct({ ...newProduct, emoji: event.target.value })} maxLength={8} /></label>
                <label className="admin-product-description">Description<input value={newProduct.description} onChange={(event) => setNewProduct({ ...newProduct, description: event.target.value })} /></label>
                <button className="login-submit" disabled={savingProduct}>{savingProduct ? "Adding product..." : "Add product"} <span>+</span></button>
              </form>
              <div className="admin-product-list">{products.map((product) => <div key={product._id}><span className="admin-product-emoji">{product.emoji}</span><div><strong>{product.name}</strong><span>{product.category} · {formatPrice(product.price)} · {product.stock} in stock</span></div><button className={product.active ? "product-live" : "product-paused"} onClick={() => toggleProduct(product)}>{product.active ? "Active" : "Hidden"}</button></div>)}</div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

function App() {
  const loginMatch = window.location.pathname.match(/^\/login\/(admin|student)\/?$/);
  if (loginMatch) {
    return <LoginPage role={loginMatch[1]} />;
  }
  if (/^\/register\/student\/?$/.test(window.location.pathname)) {
    return <RegisterPage />;
  }
  if (/^\/orders\/?$/.test(window.location.pathname)) {
    return <OrdersPage />;
  }
  if (/^\/admin\/?$/.test(window.location.pathname)) {
    return <AdminDashboard />;
  }
  return <Storefront />;
}

export default App;
