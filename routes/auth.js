import express from "express";
import { body, validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import passport from "passport";
import User from "../models/User.js";
import "../config/passport-jwt.js";
import { validateAuth } from "../middlewares/validationMiddleware.js";
import "../config/passport-google.js";
import "../config/passport-github.js";

const router = express.Router();

// Ruta de registro
router.post("/register", validateAuth, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Error de validación",
      errors: errors.array(),
    });
  }

  const { email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({
        message: "El usuario ya existe",
      });
    }
    const user = new User({ email, password });
    await user.save();

    const token = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    res.status(201).json({
      message: "Registro exitoso",
      token,
      user: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error interno del servidor",
      error: error.message,
    });
  }
});

// Ruta de login con email y password
router.post("/login", validateAuth, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      message: "Credenciales no válidas",
    });
  }

  const token = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.json({
    message: "Login exitoso",
    token,
    user: {
      id: user._id,
      email: user.email,
    },
  });
});

// Ruta protegida para obtener el perfil del usuario
router.get(
  "/profile",
  passport.authenticate("jwt", { session: false }),
  (req, res) => {
    res.json({
      message: "Acceso autorizado",
      user: req.user,
    });
  }
);

// Ruta para cerrar sesión (simplemente una respuesta informativa)
router.post("/logout", (req, res) => {
  res.status(200).json({
    message: "Sesión cerrada correctamente",
  });
});

// Ruta para iniciar el flujo de Google OAuth
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Ruta de callback de Google
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login",
    session: false,
  }),
  (req, res) => {
    const token = jwt.sign({ sub: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    const userData = JSON.stringify({
      email: req.user.email,
      id: req.user._id,
    });
    const encodedUserData = encodeURIComponent(userData);

    // Redirige al frontend con el token y los datos del usuario
    res.redirect(
      `http://localhost:5173/auth/callback?token=${token}&user=${encodedUserData}`
    );
  }
);

// Ruta para iniciar el flujo de GitHub OAuth
router.get(
  "/github",
  passport.authenticate("github", { scope: ["user:email"] })
);

// Ruta de callback de GitHub
router.get(
  "/github/callback",
  passport.authenticate("github", {
    failureRedirect: "/login",
    session: false,
  }),
  (req, res) => {
    const token = jwt.sign({ sub: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    const userData = JSON.stringify({
      email: req.user.email,
      id: req.user._id,
    });
    const encodedUserData = encodeURIComponent(userData);

    // Redirige al frontend con el token y los datos del usuario
    res.redirect(
      `http://localhost:5173/auth/callback?token=${token}&user=${encodedUserData}`
    );
  }
);

export default router;
