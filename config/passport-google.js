import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:4000/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // First, check if a user with this Google ID already exists.
        const existingUser = await User.findOne({ googleId: profile.id });
        if (existingUser) {
          // If the user exists, we're done. Return the existing user.
          return done(null, existingUser);
        }

        // If the user doesn't exist, check if an account with this email already exists.
        const userExistsWithEmail = await User.findOne({
          email: profile.emails[0].value,
        });
        if (userExistsWithEmail) {
          // You can link the Google ID to the existing account here.
          // For now, we will just return the existing account.
          userExistsWithEmail.googleId = profile.id;
          await userExistsWithEmail.save();
          return done(null, userExistsWithEmail);
        }

        // If the user does not exist, create a new user.
        const newUser = new User({
          googleId: profile.id,
          email: profile.emails[0].value,
        });
        await newUser.save();
        return done(null, newUser);
      } catch (error) {
        return done(error, false);
      }
    }
  )
);
