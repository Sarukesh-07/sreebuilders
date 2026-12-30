
import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 150 },
  location: {
    type: String,
    required: true,
    enum: ["Erode", "Tiruppur", "Coimbatore", "Karur"]
  },
  area: { type: String, trim: true, maxlength: 50 },
  requirement: { type: String, required: true, maxlength: 100 },
  createdAt: { type: Date, default: Date.now }
});

const Enquiry =
  mongoose.models.Enquiry ||
  mongoose.model("Enquiry", enquirySchema);

let cached = globalThis.mongooseCache;

if (!cached) {
  cached = globalThis.mongooseCache = {
    conn: null,
    promise: null
  };
}

async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured in Vercel");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI);
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

// IMPORTANT: Vercel requires this default export.
export default async function handler(req, res) {

  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed"
    });
  }

  try {
    const {
      name,
      phone,
      email = "",
      location,
      area = "",
      requirement
    } = req.body || {};

    if (!name || !phone || !location || !requirement) {
      return res.status(400).json({
        message: "Please fill in all required fields."
      });
    }

    if (!/^[0-9+ ()-]{8,30}$/.test(String(phone))) {
      return res.status(400).json({
        message: "Please enter a valid phone number."
      });
    }

    await connectDB();

    const saved = await Enquiry.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email).trim(),
      location,
      area: String(area).trim(),
      requirement
    });

    return res.status(201).json({
      message: "Enquiry received successfully!",
      id: saved._id
    });

  } catch (error) {
    console.error("Enquiry API error:", error);

    return res.status(500).json({
      message: "Unable to save enquiry. Please try again."
    });
  }
}
