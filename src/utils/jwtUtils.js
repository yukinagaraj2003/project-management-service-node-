const jwt = require("jsonwebtoken");
require("dotenv").config();

function generateToken(userId, role) {

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET missing in .env");
  }

  let expires = process.env.JWT_EXPIRES_IN || "1d";

  return jwt.sign(
    {
      userId: userId,
      role: role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: expires
    }
  );
}

function verifyToken(token) {

  return jwt.verify(
    token,
    process.env.JWT_SECRET
  );
}

function getUserId(token) {

  const decoded = verifyToken(token);

  console.log("DECODED:", decoded); // 🔥 debug

  // ✅ Handles both old and new tokens
  return decoded.userId || decoded.sub;
}

function getRole(token) {

  const decoded = verifyToken(token);

  return decoded.role;
}

function isValid(token) {

  try {

    verifyToken(token);

    return true;

  } catch (error) {

    return false;

  }

}

function isExpired(token) {

  try {

    jwt.verify(token, process.env.JWT_SECRET);

    return false;

  } catch (error) {

    if (error.name === "TokenExpiredError") {
      return true;
    }

    return false;

  }

}

module.exports = {

  generateToken,
  verifyToken,
  getUserId,
  getRole,
  isValid,
  isExpired

};