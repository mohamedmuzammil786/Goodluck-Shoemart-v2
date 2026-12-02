import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  RefreshCw,
  ShoppingBag,
  CheckCircle,
  XCircle,
  LogOut,
  Download,
} from "lucide-react";
import API from "./api";
import "./Admin.css";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "Casual",
  brand: "",
  image: "",
  stock: "",
};

function Admin() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const [downloadingOrder, setDownloadingOrder] = useState(null);

  // Admin logout
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  };

  // Handle unauthorized responses
  const handleUnauthorized = (error) => {
    if (error.response?.status === 401) {
      handleLogout();
      return true;
    }

    return false;
  };

  // Fetch products
  const fetchProducts = async () => {
    try {
      setLoading(true);

      const response = await API.get("/products");
      setProducts(response.data);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setMessage("Unable to load products.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch orders
  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);

      const response = await API.get("/orders");
      setOrders(response.data.orders || []);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setOrderMessage(
          error.response?.data?.message || "Unable to load orders."
        );
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  // Product form changes
  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  // Add or update product
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    const productData = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };

    try {
      if (editingId) {
        await API.put(`/products/${editingId}`, productData);
        setMessage("Product updated successfully!");
      } else {
        await API.post("/products", productData);
        setMessage("Product added successfully!");
      }

      setForm(emptyForm);
      setEditingId(null);

      await fetchProducts();
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setMessage(
          error.response?.data?.message || "Unable to save product."
        );
      }
    }
  };

  // Edit product
  const handleEdit = (product) => {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price,
      category: product.category || "Casual",
      brand: product.brand || "",
      image: product.image || "",
      stock: product.stock,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete product
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/products/${id}`);

      setMessage("Product deleted successfully!");
      await fetchProducts();
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setMessage("Unable to delete product.");
      }
    }
  };

  // Update payment status
  const handlePaymentStatus = async (orderId, paymentStatus) => {
    const action =
      paymentStatus === "paid"
        ? "mark this order as PAID"
        : "mark this order as FAILED";

    const confirmed = window.confirm(
      `Are you sure you want to ${action}? Verify the actual transaction before confirming.`
    );

    if (!confirmed) return;

    try {
      setUpdatingOrder(orderId);
      setOrderMessage("");

      const response = await API.patch(
        `/orders/${orderId}/status`,
        { paymentStatus }
      );

      setOrderMessage(response.data.message);

      await fetchOrders();
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setOrderMessage(
          error.response?.data?.message ||
            "Unable to update payment status."
        );
      }
    } finally {
      setUpdatingOrder(null);
    }
  };

  // Download customer invoice
  const handleDownloadInvoice = async (orderId) => {
    try {
      setDownloadingOrder(orderId);
      setOrderMessage("");

      const response = await API.get(
        `/orders/${orderId}/invoice`,
        {
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob(
        [response.data],
        { type: "application/pdf" }
      );

      const downloadUrl = window.URL.createObjectURL(pdfBlob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Invoice-${orderId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Give the browser time to start the download
      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 2000);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        let errorMessage = "Unable to download invoice.";

        if (error.response?.data instanceof Blob) {
          try {
            const errorData = JSON.parse(
              await error.response.data.text()
            );

            errorMessage = errorData.message || errorMessage;
          } catch {
            // Use default error message
          }
        } else {
          errorMessage =
            error.response?.data?.message || errorMessage;
        }

        setOrderMessage(errorMessage);
      }
    } finally {
      setDownloadingOrder(null);
    }
  };

  // Cancel product editing
  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  // Format price
  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(price) || 0);

  // Format date
  const formatDate = (date) =>
    date ? new Date(date).toLocaleString("en-IN") : "Not available";

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1>
            GOODLUCK<span>.</span>
          </h1>
          <p>SHOEMART ADMIN PANEL</p>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <a href="/">View Storefront ↗</a>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              padding: "10px 14px",
              border: "1px solid #ddd",
              borderRadius: "7px",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main className="admin-container">
        {/* PRODUCT MANAGEMENT */}
        <div className="admin-title">
          <div>
            <p className="admin-eyebrow">STORE MANAGEMENT</p>
            <h2>Product Management</h2>
            <p>Manage your store's footwear collection.</p>
          </div>

          <div className="product-count">
            <Package />
            <div>
              <strong>{products.length}</strong>
              <span>Total Products</span>
            </div>
          </div>
        </div>

        {/* ADD / EDIT PRODUCT */}
        <section className="admin-form-card">
          <h3>{editingId ? "Edit Product" : "Add New Product"}</h3>

          <form onSubmit={handleSubmit}>
            <div className="admin-form-grid">
              <label>
                Product Name *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Air Runner"
                  required
                />
              </label>

              <label>
                Brand
                <input
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  placeholder="e.g. Nike"
                />
              </label>

              <label>
                Price (₹) *
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Category *
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option>Casual</option>
                  <option>Running</option>
                  <option>Sports</option>
                  <option>Formal</option>
                  <option>Boots</option>
                  <option>Sandals</option>
                  <option>Slippers</option>
                </select>
              </label>

              <label>
                Stock Quantity *
                <input
                  name="stock"
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Product Image URL
                <input
                  name="image"
                  type="url"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://example.com/shoe.jpg"
                />
              </label>
            </div>

            <label className="admin-description">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the footwear..."
                rows="3"
              />
            </label>

            <div className="admin-form-actions">
              <button className="admin-submit" type="submit">
                <Plus size={17} />
                {editingId ? "Update Product" : "Add Product"}
              </button>

              {editingId && (
                <button
                  className="admin-cancel"
                  type="button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {message && <p className="admin-message">{message}</p>}
        </section>

        {/* ALL PRODUCTS */}
        <section className="admin-products">
          <div className="admin-products-heading">
            <h3>All Products</h3>

            <button onClick={fetchProducts} className="refresh-button">
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <p className="admin-empty">No products added yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="admin-product-name">
                          {product.image ? (
                            <img src={product.image} alt={product.name} />
                          ) : (
                            <div className="admin-no-image">
                              <Package size={20} />
                            </div>
                          )}

                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.brand}</span>
                          </div>
                        </div>
                      </td>

                      <td>{product.category}</td>
                      <td>{formatPrice(product.price)}</td>
                      <td>{product.stock}</td>

                      <td>
                        <div className="admin-actions">
                          <button
                            onClick={() => handleEdit(product)}
                            aria-label="Edit product"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="delete-action"
                            onClick={() => handleDelete(product._id)}
                            aria-label="Delete product"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ORDER MANAGEMENT */}
        <section className="admin-products admin-orders">
          <div className="admin-products-heading">
            <div>
              <p className="admin-eyebrow">CUSTOMER PURCHASES</p>
              <h3>
                <ShoppingBag size={21} /> Order Management ({orders.length})
              </h3>
            </div>

            <button onClick={fetchOrders} className="refresh-button">
              <RefreshCw size={16} /> Refresh Orders
            </button>
          </div>

          {orderMessage && (
            <p className="admin-message">{orderMessage}</p>
          )}

          {ordersLoading ? (
            <p>Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="admin-empty">No customer orders yet.</p>
          ) : (
            <div className="admin-order-list">
              {orders.map((order) => (
                <article className="admin-order-card" key={order._id}>
                  <div className="admin-order-top">
                    <div>
                      <strong>{order.orderId}</strong>
                      <span>{formatDate(order.createdAt)}</span>
                    </div>

                    <span
                      className={`payment-status ${order.paymentStatus}`}
                    >
                      {order.paymentStatus?.toUpperCase() || "PENDING"}
                    </span>
                  </div>

                  <div className="admin-order-customer">
                    <h4>Customer Details</h4>
                    <p>
                      <strong>Name:</strong> {order.customer?.name}
                    </p>
                    <p>
                      <strong>Phone:</strong> {order.customer?.phone}
                    </p>
                    <p>
                      <strong>Address:</strong> {order.customer?.address}
                    </p>
                  </div>

                  <div className="admin-order-items">
                    <h4>Ordered Items</h4>

                    {order.items?.map((item, index) => (
                      <div
                        className="admin-order-item"
                        key={`${order._id}-${index}`}
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>

                        <strong>
                          {formatPrice(
                            Number(item.price) * Number(item.quantity)
                          )}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="admin-order-total">
                    <span>Total Amount</span>
                    <strong>{formatPrice(order.totalAmount)}</strong>
                  </div>

                  <div className="admin-order-utr">
                    <h4>UPI Transaction Reference</h4>
                    <p>
                      {order.utrNumber ||
                        "Customer has not submitted a UTR yet."}
                    </p>
                  </div>

                  <div className="admin-order-actions">
                    <button
                      className="verify-payment-button"
                      disabled={
                        updatingOrder === order.orderId ||
                        order.paymentStatus === "paid" ||
                        !order.utrNumber
                      }
                      onClick={() =>
                        handlePaymentStatus(order.orderId, "paid")
                      }
                    >
                      <CheckCircle size={16} />
                      {updatingOrder === order.orderId
                        ? "Updating..."
                        : "Verify & Mark Paid"}
                    </button>

                    <button
                      className="fail-payment-button"
                      disabled={
                        updatingOrder === order.orderId ||
                        order.paymentStatus === "failed" ||
                        order.paymentStatus === "paid"
                      }
                      onClick={() =>
                        handlePaymentStatus(order.orderId, "failed")
                      }
                    >
                      <XCircle size={16} />
                      Mark Failed
                    </button>
                  </div>

                  {/* DOWNLOAD INVOICE */}
                  {order.invoicePath && order.paymentStatus === "paid" && (
                    <div className="admin-payment-note">
                      <p>Invoice generated successfully.</p>

                      <button
                        type="button"
                        className="refresh-button"
                        disabled={downloadingOrder === order.orderId}
                        onClick={() =>
                          handleDownloadInvoice(order.orderId)
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          marginTop: "8px",
                        }}
                      >
                        <Download size={16} />
                        {downloadingOrder === order.orderId
                          ? "Downloading..."
                          : "Download Invoice PDF"}
                      </button>
                    </div>
                  )}

                  {!order.utrNumber &&
                    order.paymentStatus === "pending" && (
                      <p className="admin-payment-note">
                        Waiting for the customer to submit a transaction reference.
                      </p>
                    )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Admin;