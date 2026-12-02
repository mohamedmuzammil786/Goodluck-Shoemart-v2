
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/Product");
const generateInvoice = require("../utils/invoiceGenerator");
const protectAdmin = require("../middleware/authMiddleware");

// Create a new order (Customer)
router.post("/", async (req, res) => {
  try {
    const { customer, items } = req.body;

    if (
      !customer?.name?.trim() ||
      !customer?.phone?.trim() ||
      !customer?.address?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide customer details and order items"
      });
    }

    const validItems = items.every((item) => {
      const productId = item.productId || item._id || item.id;

      return (
        productId &&
        mongoose.Types.ObjectId.isValid(productId) &&
        Number.isInteger(Number(item.quantity)) &&
        Number(item.quantity) > 0
      );
    });

    if (!validItems) {
      return res.status(400).json({
        message: "Invalid product ID or quantity"
      });
    }

    // Combine duplicate products
    const quantityMap = new Map();

    for (const item of items) {
      const productId = String(
        item.productId || item._id || item.id
      );

      const quantity = Number(item.quantity);

      quantityMap.set(
        productId,
        (quantityMap.get(productId) || 0) + quantity
      );
    }

    const productIds = [...quantityMap.keys()];

    // Fetch actual products from MongoDB
    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        message: "One or more products are unavailable"
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const product of products) {
      const quantity = quantityMap.get(
        product._id.toString()
      );

      if (product.stock < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}`
        });
      }

      const price = Number(product.price);

      orderItems.push({
        productId: product._id.toString(),
        name: product.name,
        price,
        quantity
      });

      totalAmount += price * quantity;
    }

    totalAmount = Math.round(totalAmount * 100) / 100;

    const orderId = `GL-${Date.now()}`;

    const order = await Order.create({
      orderId,
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        address: customer.address.trim()
      },
      items: orderItems,
      totalAmount
    });

    res.status(201).json({
      message: "Order created successfully",
      order
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(500).json({
      message: "Failed to create order"
    });
  }
});

// Customer submits UPI transaction reference number
router.post("/:orderId/utr", async (req, res) => {
  try {
    const { utrNumber } = req.body;

    if (
      !utrNumber ||
      !/^[a-zA-Z0-9]{8,30}$/.test(utrNumber.trim())
    ) {
      return res.status(400).json({
        message: "Please enter a valid transaction reference number"
      });
    }

    const order = await Order.findOne({
      orderId: req.params.orderId
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.paymentStatus !== "pending") {
      return res.status(400).json({
        message: "This order is not awaiting payment"
      });
    }

    if (order.utrNumber) {
      return res.status(400).json({
        message: "A transaction reference has already been submitted"
      });
    }

    order.utrNumber = utrNumber.trim();
    await order.save();

    res.json({
      message:
        "Transaction reference submitted successfully. Payment is awaiting admin verification.",
      order
    });
  } catch (error) {
    console.error("UTR submission error:", error);

    res.status(500).json({
      message: "Unable to submit transaction reference"
    });
  }
});

// Get all orders (Admin only)
router.get("/", protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({
      createdAt: -1
    });

    res.json({
      message: "Orders retrieved successfully",
      orders
    });
  } catch (error) {
    console.error("Get orders error:", error);

    res.status(500).json({
      message: "Failed to retrieve orders"
    });
  }
});

// Download invoice (Admin only)
router.get("/:orderId/invoice", protectAdmin, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.paymentStatus !== "paid" || !order.invoicePath) {
      return res.status(404).json({
        message: "Invoice is not available for this order"
      });
    }

    // Only allow files inside the invoices folder
    const invoiceFolder = path.resolve(__dirname, "../invoices");
    const invoiceFileName = path.basename(order.invoicePath);
    const invoiceFilePath = path.join(
      invoiceFolder,
      invoiceFileName
    );

    if (
      path.dirname(invoiceFilePath) !== invoiceFolder ||
      !fs.existsSync(invoiceFilePath)
    ) {
      return res.status(404).json({
        message: "Invoice PDF not found"
      });
    }

    res.download(
      invoiceFilePath,
      invoiceFileName,
      (error) => {
        if (error) {
          console.error("Invoice download error:", error);

          if (!res.headersSent) {
            res.status(500).json({
              message: "Unable to download invoice"
            });
          }
        }
      }
    );
  } catch (error) {
    console.error("Invoice route error:", error);

    res.status(500).json({
      message: "Failed to download invoice"
    });
  }
});

// Update payment status and generate invoice (Admin only)
router.patch(
  "/:orderId/status",
  protectAdmin,
  async (req, res) => {
    try {
      const { paymentStatus } = req.body;

      if (!["paid", "failed"].includes(paymentStatus)) {
        return res.status(400).json({
          message: "Payment status must be paid or failed"
        });
      }

      const order = await Order.findOne({
        orderId: req.params.orderId
      });

      if (!order) {
        return res.status(404).json({
          message: "Order not found"
        });
      }

      if (
        order.paymentStatus === "paid" &&
        paymentStatus === "failed"
      ) {
        return res.status(400).json({
          message: "A paid order cannot be changed to failed"
        });
      }

      if (
        order.paymentStatus === "paid" &&
        paymentStatus === "paid"
      ) {
        return res.json({
          message: "Order is already paid",
          order
        });
      }

      if (paymentStatus === "paid") {
        if (!order.utrNumber) {
          return res.status(400).json({
            message: "Customer has not submitted a transaction reference"
          });
        }

        const invoicePath = await generateInvoice({
          ...order.toObject(),
          paymentStatus: "paid"
        });

        order.invoicePath = `invoices/${path.basename(invoicePath)}`;
        order.paymentStatus = "paid";
      } else {
        order.paymentStatus = "failed";
      }

      await order.save();

      res.json({
        message:
          paymentStatus === "paid"
            ? "Payment verified and PDF invoice generated successfully"
            : "Order marked as failed",
        order
      });
    } catch (error) {
      console.error("Order status update error:", error);

      res.status(500).json({
        message: "Failed to update payment status or generate invoice"
      });
    }
  }
);

module.exports = router;
