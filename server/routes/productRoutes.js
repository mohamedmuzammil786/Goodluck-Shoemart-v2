
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const protectAdmin = require("../middleware/authMiddleware");

// GET - Get all products (Public)
router.get("/", async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true
    }).sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// POST - Add a new product (Admin only)
router.post("/", protectAdmin, async (req, res) => {
  try {
    const product = new Product(req.body);
    const savedProduct = await product.save();

    res.status(201).json(savedProduct);
  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// PUT - Update a product (Admin only)
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedProduct) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json(updatedProduct);
  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// DELETE - Delete a product (Admin only)
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(
      req.params.id
    );

    if (!deletedProduct) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;
