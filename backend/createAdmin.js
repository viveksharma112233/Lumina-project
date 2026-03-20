require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./src/models/User");

const createAdmin = async () => {
  try {
    // 1. Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // 2. Check if admin exists
    const adminExists = await User.findOne({ email: "admin@lumina.com" });
    if (adminExists) {
      console.log("⚠️ Admin already exists! You can log in now.");
      process.exit();
    }

    // 3. Create the Admin user
    await User.create({
      name: "System Admin",
      email: "admin@lumina.com",
      password: "password123",
      role: "admin",
      isVerified: true,
    });

    console.log("🎉 Admin account created successfully!");
  } catch (error) {
    console.error("❌ Error creating admin:", error.message);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

createAdmin();
