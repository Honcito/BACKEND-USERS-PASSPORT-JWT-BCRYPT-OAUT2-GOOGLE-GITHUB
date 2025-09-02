
import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github";
import User from "../models/User.js";
import axios from "axios";

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: "/auth/github/callback",
      // Añadir el scope de correos, que ya tengo
      scope: ["user:email"],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const existingUser = await User.findOne({ githubId: profile.id });
        if (existingUser) {
          return done(null, existingUser);
        }

        let userEmail = null;

        // 1. Revisa si GitHub dio un correo en el perfil principal
        if (profile.emails && profile.emails.length > 0) {
          userEmail = profile.emails[0].value;
        }

        // 2. Si no hay correo, hacemos una petición a la API de GitHub para obtener la lista de correos
        if (!userEmail) {
          const response = await axios.get(
            "https://api.github.com/user/emails",
            {
              headers: {
                Authorization: `token ${accessToken}`,
              },
            }
          );

          // Busca el primer correo verificado y marcado como primario
          const primaryEmail = response.data.find(
            (email) => email.primary && email.verified
          );
          if (primaryEmail) {
            userEmail = primaryEmail.email;
          }
        }

        if (!userEmail) {
          // Si después de ambos intentos, el correo sigue siendo nulo, falla la autenticación
          return done(null, false, {
            message: "No se pudo obtener un correo electrónico válido.",
          });
        }

        const newUser = new User({
          githubId: profile.id,
          email: userEmail,
        });

        await newUser.save();
        return done(null, newUser);
      } catch (error) {
        return done(error, false);
      }
    }
  )
);
