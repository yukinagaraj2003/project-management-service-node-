const jwtUtils = require("../utils/jwtUtils");

async function authMiddleware(req, res, next) {

  try {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authorization token missing"
      });
    }

    const token = authHeader.split(" ")[1];

    if (!jwtUtils.isValid(token)) {
      return res.status(401).json({
        message: "Invalid token"
      });
    }

    if (jwtUtils.isExpired(token)) {
      return res.status(401).json({
        message: "Token expired"
      });
    }

    const userId = jwtUtils.getUserId(token);
    const role = jwtUtils.getRole(token);

    req.user = {
      id: userId,   // ✅ IMPORTANT FIX
      role: role
    };

    console.log("REQ.USER:", req.user); // debug

    next();

  } catch (error) {

    return res.status(401).json({
      message: "Unauthorized"
    });

  }

}

module.exports = authMiddleware;