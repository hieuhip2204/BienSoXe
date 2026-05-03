require("dotenv").config();
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const pool = require("./db");

const app = express();
app.use(express.json());

app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:3002"],
    methods: ["GET", "POST"],
  })
);

// Tạo thư mục uploads
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Multer
const upload = multer({ storage: multer.memoryStorage() });

// AI URL
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000/detect";

app.get("/health", (req, res) => res.json({ status: "ok" }));

// ===========================================================
// =============== AUTO CHECKIN + CHECKOUT ====================
// ===========================================================
app.post("/api/check", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "no_image" });

    // Gửi ảnh sang AI
    const FormData = require("form-data");
    const form = new FormData();
    form.append("file", req.file.buffer, "image.jpg");

    const aiRes = await axios.post(AI_URL, form, {
      headers: form.getHeaders(),
    });

    const data = aiRes.data;
    if (data.status !== "ok")
      return res.json({ status: "no_plate" });

    let license = data.license || "UNKNOWN";
    license = license.replace(/\s+/g, "").toUpperCase();


    // Lưu file ảnh
    const fileName = `${Date.now()}_${license}.jpg`;
    fs.writeFileSync(path.join(uploadDir, fileName), req.file.buffer);

    // Kiểm tra xem xe có trong bãi chưa
    const conn = await pool.getConnection();
    const [rows] = await conn.query(
      "SELECT * FROM vehicles WHERE license_plate=? AND status='IN' ORDER BY checkin_time DESC LIMIT 1",
      [license]
    );

    // =====================================================
    // ======================== CHECKOUT ====================
    // =====================================================
    if (rows.length > 0) {
      const v = rows[0];
      const checkin = new Date(v.checkin_time);
      const checkout = new Date();

      const diffH = Math.ceil((checkout - checkin) / (1000 * 60 * 60));
      const fee = diffH * 10000;

      // Update vehicles table
      await conn.query(
        "UPDATE vehicles SET status='OUT', checkout_time=NOW() WHERE id=?",
        [v.id]
      );

      // Insert history
      await conn.query(
        "INSERT INTO history (license_plate, checkin_time, checkout_time, total_fee) VALUES (?, ?, NOW(), ?)",
        [license, v.checkin_time, fee]
      );

      conn.release();

      return res.json({
        status: "checkout",
        license,
        fee,
      });
    }

    // =====================================================
    // ========================= CHECKIN ====================
    // =====================================================
    await conn.query(
      "INSERT INTO vehicles (license_plate, checkin_time, image_path, status) VALUES (?, NOW(), ?, 'IN')",
      [license, fileName]
    );
    conn.release();

    return res.json({
      status: "checkin",
      license,
    });

  } catch (err) {
    console.error("CHECK ERROR:", err);
    return res.status(500).json({ error: "server_error", detail: err.message });
  }
});

// =========================================================
// GET LIST xe đang IN
// =========================================================
app.get("/api/vehicles", async (req, res) => {
  const conn = await pool.getConnection();
  const [rows] = await conn.query(
    "SELECT * FROM vehicles WHERE status='IN' ORDER BY checkin_time DESC"
  );
  conn.release();
  res.json(rows);
});

// =========================================================
// GET HISTORY
// =========================================================
app.get("/api/history", async (req, res) => {
  const conn = await pool.getConnection();
  const [rows] = await conn.query(
    "SELECT * FROM history ORDER BY id DESC LIMIT 200"
  );
  conn.release();
  res.json(rows);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on ${PORT}`));
