
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER
exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      organizationName,
      address
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (!["donor", "organization"].includes(role)) {
      return res.status(400).json({
        message: "Invalid registration role"
      });
    }

    if (role === "organization" && !organizationName) {
      return res.status(400).json({
        message: "Organization name is required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      phone,
      organizationName,
      address,
      isVerified: role === "donor"
    });

    res.status(201).json({
      message: role === "organization"
        ? "Registration successful. Await admin verification."
        : "Registration successful!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase()
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// GET THE AUTHENTICATED USER'S PROFILE
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "_id name email role phone organizationName address isVerified"
    );

    if (!user) {
      return res.status(404).json({ message: "Account not found." });
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || "",
      organizationName: user.organizationName || "",
      address: user.address || "",
      isVerified: user.isVerified
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// UPDATE ONLY THE AUTHENTICATED USER'S ALLOWED PROFILE DETAILS
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, phone, address, organizationName } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address."
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.id }
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already in use by another account."
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Account not found." });
    }

    user.name = String(name).trim();
    user.email = normalizedEmail;
    user.phone = String(phone || "").trim();
    user.address = String(address || "").trim();

    if (user.role === "organization") {
      if (!organizationName || !String(organizationName).trim()) {
        return res.status(400).json({
          message: "Organization name is required."
        });
      }
      user.organizationName = String(organizationName).trim();
    }

    await user.save();

    res.json({
      message: "Profile updated successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        organizationName: user.organizationName || "",
        address: user.address || "",
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// CHANGE THE AUTHENTICATED USER'S PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current and new passwords are required."
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: "New password must contain at least 6 characters."
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Account not found." });
    }

    const passwordMatches = await bcrypt.compare(
      String(currentPassword),
      user.password
    );

    if (!passwordMatches) {
      return res.status(400).json({
        message: "Current password is incorrect."
      });
    }

    user.password = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    res.json({ message: "Password changed successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
