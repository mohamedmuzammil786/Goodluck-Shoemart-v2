
const express = require("express");
const router = express.Router();

router.post("/create-upi", (req, res) => {
  const { amount, orderId } = req.body;

  if (!amount || !orderId) {
    return res.status(400).json({
      message: "Amount and order ID are required"
    });
  }

  const upiId = process.env.UPI_ID;

  if (!upiId) {
    return res.status(500).json({
      message: "UPI ID is not configured"
    });
  }

  const params = new URLSearchParams({
    pa: upiId,
    pn: "Goodluck Shoemart",
    am: Number(amount).toFixed(2),
    cu: "INR",
    tn: `Order ${orderId}`
  });

  res.json({
    upiId,
    paymentLink: `upi://pay?${params.toString()}`
  });
});

module.exports = router;
