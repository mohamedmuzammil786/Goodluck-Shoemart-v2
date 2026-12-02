
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const generateInvoice = (order) => {
  return new Promise((resolve, reject) => {
    try {
      const invoiceFolder = path.join(__dirname, "../invoices");

      if (!fs.existsSync(invoiceFolder)) {
        fs.mkdirSync(invoiceFolder, { recursive: true });
      }

      const safeOrderId = order.orderId.replace(/[^a-zA-Z0-9-]/g, "");
      const filePath = path.join(
        invoiceFolder,
        `Invoice-${safeOrderId}.pdf`
      );

      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);

      stream.on("finish", () => resolve(filePath));
      stream.on("error", reject);
      doc.on("error", reject);

      doc.pipe(stream);

      // Store details
      doc.fontSize(24).font("Helvetica-Bold")
        .text("GOODLUCK SHOEMART", { align: "center" });

      doc.moveDown(0.5);
      doc.fontSize(11).font("Helvetica")
        .text("OFFICIAL PAYMENT INVOICE", { align: "center" });

      doc.moveDown(2);

      // Invoice details
      doc.fontSize(12).font("Helvetica-Bold")
        .text(`Invoice ID: INV-${safeOrderId}`);

      doc.font("Helvetica")
        .text(`Order ID: ${order.orderId}`)
        .text(`Date: ${new Date().toLocaleDateString("en-IN")}`)
        .text(`Payment Status: ${order.paymentStatus.toUpperCase()}`);

      doc.moveDown();

      // Customer details
      doc.font("Helvetica-Bold").text("CUSTOMER DETAILS");
      doc.font("Helvetica")
        .text(`Name: ${order.customer.name}`)
        .text(`Phone: ${order.customer.phone}`)
        .text(`Address: ${order.customer.address}`);

      doc.moveDown();

      // Products
      doc.font("Helvetica-Bold").text("ORDER ITEMS");
      doc.moveDown(0.5);

      doc.text("Product", 50, doc.y, { continued: true })
        .text("Qty", 300, doc.y, { continued: true })
        .text("Price", 360, doc.y, { continued: true })
        .text("Total", 450, doc.y);

      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);

      order.items.forEach((item) => {
        const quantity = Number(item.quantity);
        const price = Number(item.price);
        const itemTotal = quantity * price;

        doc.text(item.name, 50, doc.y, { width: 240, continued: true })
          .text(String(quantity), 300, doc.y, { continued: true })
          .text(`Rs. ${price.toFixed(2)}`, 360, doc.y, { continued: true })
          .text(`Rs. ${itemTotal.toFixed(2)}`, 450, doc.y);
        
        doc.moveDown(0.5);
      });

      doc.moveDown();
      doc.fontSize(14).font("Helvetica-Bold")
        .text(`Grand Total: Rs. ${Number(order.totalAmount).toFixed(2)}`, {
          align: "right"
        });

      doc.moveDown(2);
      doc.fontSize(11).font("Helvetica")
        .text("Thank you for shopping with Goodluck Shoemart!", {
          align: "center"
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = generateInvoice;
