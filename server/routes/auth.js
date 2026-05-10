import crypto from "node:crypto";
import express from "express";
import { config, requireEnv } from "../lib/config.js";
import { upsertUserProfile } from "../lib/supabase.js";

export const authRouter = express.Router();

authRouter.get("/github", (req, res, next) => {
  try {
    const clientId = requireEnv(config.github.clientId, "GITHUB_CLIENT_ID");
    const state = crypto.randomBytes(24).toString("hex");
    req.session.oauthState = state;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: config.github.callbackUrl,
      scope: "read:user user:email repo",
      state
    });

    res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  } catch (error) {
    next(error);
  }
});

authRouter.get("/github/callback", async (req, res, next) => {
  try {
    const { code, state } = req.query;

    if (!code || state !== req.session.oauthState) {
      const error = new Error("Invalid OAuth callback");
      error.status = 400;
      throw error;
    }

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        client_id: requireEnv(config.github.clientId, "GITHUB_CLIENT_ID"),
        client_secret: requireEnv(config.github.clientSecret, "GITHUB_CLIENT_SECRET"),
        code,
        redirect_uri: config.github.callbackUrl
      })
    });

    const tokenBody = await tokenResponse.json();

    if (!tokenBody.access_token) {
      const error = new Error(tokenBody.error_description ?? "GitHub OAuth token exchange failed");
      error.status = 401;
      throw error;
    }

    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        authorization: `Bearer ${tokenBody.access_token}`,
        accept: "application/vnd.github+json",
        "user-agent": "mendi/0.1.0"
      }
    });
    const githubUser = await userResponse.json();

    req.session.user = {
      githubId: String(githubUser.id),
      login: githubUser.login,
      avatarUrl: githubUser.avatar_url
    };
    req.session.githubToken = tokenBody.access_token;
    req.session.oauthState = null;

    await upsertUserProfile({
      github_id: String(githubUser.id),
      github_login: githubUser.login,
      avatar_url: githubUser.avatar_url,
      token_usage: 0,
      updated_at: new Date().toISOString()
    });

    res.redirect(config.appUrl);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("mendi.sid");
    res.json({ ok: true });
  });
});
