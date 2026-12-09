const crypto = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("node:path");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const User = require("./model/user");
const Product = require("./model/product");
const Order = require("./model/order");
const seedProducts = require("./data/seedProducts");
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const SHIPPING_FEE = 49;
const FREE_SHIPPING_THRESHOLD = 999;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const createToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || "student",
});

const requireAuth = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Please sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    const user = await User.findById(payload.sub).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Your session is no longer valid. Please sign in again." });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Your session is invalid or expired. Please sign in again." });
    }
    next(error);
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Administrator access is required." });
  }
  next();
};

const isValidOrderAddress = (address) => {
  if (!address || typeof address !== "object") return false;
  const required = ["fullName", "phone", "addressLine", "city", "state", "pincode"];
  return required.every((field) => typeof address[field] === "string" && address[field].trim().length > 0);
};

app.get("/", (req, res) => {
  res.json({ message: "StudentMart API is running" });
});

app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== "string" || name.trim().length < 3 || typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ message: "Enter a valid name, email, and password with at least 6 characters." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return res.status(409).json({ message: "Email already registered." });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    role: "student",
  });

  res.status(201).json({ message: "Registration successful.", user: publicUser(user) });
});

app.post("/api/login", async (req, res) => {
  const { email, password, role = "student" } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !["student", "admin"].includes(role)) {
    return res.status(400).json({ message: "Valid email, password, and account type are required." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || (user.role || "student") !== role) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const isHashedPassword = /^\$2[aby]\$/.test(user.password);
  const passwordMatches = isHashedPassword
    ? await bcrypt.compare(password, user.password)
    : user.password === password;

  if (!passwordMatches) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  if (!isHashedPassword) {
    user.password = await bcrypt.hash(password, 12);
    await user.save();
  }

  res.json({
    message: "Login successful.",
    token: createToken(user),
    user: publicUser(user),
  });
});

app.get("/api/products", async (req, res) => {
  const filter = { active: true };
  if (typeof req.query.category === "string" && req.query.category !== "All") {
    filter.category = req.query.category;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.name = { $regex: req.query.search.trim(), $options: "i" };
  }
  const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ products });
});

app.get("/api/orders", requireAuth, async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
});

app.post("/api/orders", requireAuth, async (req, res) => {
  const { items, shippingAddress, paymentMethod = "cod" } = req.body;
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return res.status(400).json({ message: "Your cart is empty or contains too many items." });
  }
  if (!isValidOrderAddress(shippingAddress)) {
    return res.status(400).json({ message: "Enter all required delivery details." });
  }
  if (!/^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(shippingAddress.phone.trim())) {
    return res.status(400).json({ message: "Enter a valid 10-digit phone number." });
  }
  if (!/^\d{6}$/.test(shippingAddress.pincode.trim())) {
    return res.status(400).json({ message: "Enter a valid 6-digit PIN code." });
  }
  if (paymentMethod !== "cod") {
    return res.status(400).json({ message: "Cash on delivery is the only payment method currently available." });
  }

  const quantities = new Map();
  for (const item of items) {
    if (!item || !mongoose.isValidObjectId(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
      return res.status(400).json({ message: "One or more cart items are invalid." });
    }
    quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
  }

  const productIds = [...quantities.keys()];
  const foundProducts = await Product.find({ _id: { $in: productIds }, active: true });
  if (foundProducts.length !== productIds.length) {
    return res.status(409).json({ message: "Some items in your cart are no longer available. Refresh your cart and try again." });
  }
  const productById = new Map(foundProducts.map((product) => [product._id.toString(), product]));

  const orderItems = productIds.map((productId) => {
    const product = productById.get(productId);
    return { productId: product._id, name: product.name, price: product.price, quantity: quantities.get(productId) };
  });
  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const reserved = [];

  try {
    for (const item of orderItems) {
      const product = await Product.findOneAndUpdate(
        { _id: item.productId, active: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!product) {
        const error = new Error(`Not enough stock for ${item.name}.`);
        error.status = 409;
        throw error;
      }
      reserved.push(item);
    }

    const order = await Order.create({
      orderNumber: `SM-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      userId: req.user._id,
      items: orderItems,
      shippingAddress: Object.fromEntries(Object.entries(shippingAddress).map(([key, value]) => [key, value.trim()])),
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod,
    });

    return res.status(201).json({ message: "Order placed successfully.", order });
  } catch (error) {
    await Promise.all(reserved.map((item) => Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } })));
    throw error;
  }
});

app.get("/api/admin/orders", requireAuth, requireAdmin, async (req, res) => {
  const orders = await Order.find().populate("userId", "name email").sort({ createdAt: -1 }).lean();
  res.json({ orders });
});

app.patch("/api/admin/orders/:id/status", requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body;
  const validStatuses = ["confirmed", "processing", "shipped", "delivered", "cancelled"];
  if (!validStatuses.includes(status) || !mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order or order status." });
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ message: "Order not found." });
  }

  const allowedTransitions = {
    placed: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };
  if (!allowedTransitions[order.status].includes(status)) {
    return res.status(409).json({ message: `An order cannot move from ${order.status} to ${status}.` });
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: { status, ...(status === "delivered" ? { paymentStatus: "paid" } : {}) } },
    { new: true, runValidators: true }
  );
  if (!updated) {
    return res.status(409).json({ message: "This order changed while you were updating it. Refresh and try again." });
  }

  if (status === "cancelled") {
    await Promise.all(order.items.map((item) => Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } })));
  }
  res.json({ message: "Order status updated.", order: updated });
});

app.get("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 }).lean();
  res.json({ products });
});

app.post("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  const { name, category, price, stock } = req.body;
  if (typeof name !== "string" || !name.trim() || typeof category !== "string" || !category.trim() || !Number.isFinite(Number(price)) || !Number.isInteger(Number(stock))) {
    return res.status(400).json({ message: "Product name, category, valid price, and whole-number stock are required." });
  }
  const product = await Product.create({ ...req.body, name: name.trim(), category: category.trim(), price: Number(price), stock: Number(stock) });
  res.status(201).json({ message: "Product created.", product });
});

app.patch("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid product ID." });
  }
  const allowedFields = ["name", "description", "category", "price", "oldPrice", "rating", "badge", "emoji", "color", "stock", "active"];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!product) {
    return res.status(404).json({ message: "Product not found." });
  }
  res.json({ message: "Product updated.", product });
});

app.get("/api/users/:id", requireAuth, async (req, res) => {
  if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ message: "You can only access your own profile." });
  }
  const user = await User.findById(req.params.id).select("-password");
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }
  res.json(user);
});

app.put("/api/users/:id", requireAuth, async (req, res) => {
  if (req.user.role !== "admin" && req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ message: "You can only update your own profile." });
  }
  const { name, email } = req.body;
  const updates = {};
  if (typeof name === "string" && name.trim()) updates.name = name.trim();
  if (typeof email === "string" && email.trim()) updates.email = email.trim().toLowerCase();
  try {
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json({ message: "Profile updated.", user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That email is already in use." });
    }
    throw error;
  }
});

app.put("/api/users/:id/password", requireAuth, async (req, res) => {
  if (req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ message: "You can only update your own password." });
  }
  const { oldPassword, newPassword } = req.body;
  if (typeof oldPassword !== "string" || typeof newPassword !== "string" || newPassword.length < 6) {
    return res.status(400).json({ message: "Enter your current password and a new password with at least 6 characters." });
  }
  const user = await User.findById(req.params.id);
  if (!user || !(await bcrypt.compare(oldPassword, user.password))) {
    return res.status(401).json({ message: "Current password is incorrect." });
  }
  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: "Password changed successfully." });
});

app.use((req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
  console.error("API error:", error);
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    return res.status(409).json({ message: "This record already exists." });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  res.status(error.status || 500).json({ message: error.status ? error.message : "Server error. Please try again." });
});

async function startServer() {
  if (!process.env.MONGO_URI || !JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET must be configured in server/.env.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected.");

  await Product.bulkWrite(seedProducts.map((product) => ({
    updateOne: {
      filter: { name: product.name },
      update: { $setOnInsert: product },
      upsert: true,
    },
  })));
  console.log("StudentMart sample catalog is ready.");

  app.listen(PORT, () => {
    console.log(`StudentMart API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Unable to start StudentMart API:", error.message);
  process.exitCode = 1;
});
