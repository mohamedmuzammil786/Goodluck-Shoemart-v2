
import { QRCodeSVG } from "qrcode.react";

function UPIPayment({ amount, orderId }) {
  const upiId = "mohamedmuzammil20804@oksbi";

  const paymentLink = `upi://pay?pa=${encodeURIComponent(
    upiId
  )}&pn=${encodeURIComponent(
    "Goodluck Shoemart"
  )}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
    `Order ${orderId}`
  )}`;

  return (
    <div style={{ textAlign: "center", padding: "24px" }}>
      <h2>Pay with UPI</h2>

      <h3>₹{Number(amount).toFixed(2)}</h3>

      <QRCodeSVG
        value={paymentLink}
        size={230}
        level="H"
        includeMargin={true}
      />

      <p>Scan using Google Pay, PhonePe or Paytm</p>

      <p>
        UPI ID: <strong>{upiId}</strong>
      </p>

      <button
        onClick={() => {
          window.location.href = paymentLink;
        }}
      >
        Pay using UPI App
      </button>

      <p>Order ID: {orderId}</p>
    </div>
  );
}

export default UPIPayment;
