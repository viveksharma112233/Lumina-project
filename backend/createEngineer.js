require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./src/models/User");

const createEngineer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const engineerExists = await User.findOne({ email: "engineer@lumina.com" });
    if (engineerExists) {
      console.log("⚠️ Engineer already exists! You can log in now.");
      process.exit();
    }

    // Notice the role is set to 'engineer' here!
    await User.create({
      name: "System Engineer",
      email: "engineer@lumina.com",
      password: "password123",
      role: "engineer",
      isVerified: true,
    });

    console.log("👷 Engineer account created successfully!");
  } catch (error) {
    console.error("❌ Error creating engineer:", error.message);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

createEngineer();
