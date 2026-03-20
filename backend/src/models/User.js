const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // Make sure you installed this!

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'engineer'], required: true },
  avatar: { type: String, default: '' },
  isVerified: { type: Boolean, default: true }, // Set to true for the demo
  lastActive: { type: Date, default: Date.now },
  preferences: {
    theme: { type: String, enum: ['light', 'dark'], default: 'dark' },
    notifications: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: true }
  }
}, { timestamps: true });

// Hash the password before saving it to the database
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// This is the function the login controller uses to check the password!
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);