export function requireSession(req, _res, next) {
  if (!req.session?.user || !req.session?.githubToken) {
    const error = new Error("Authentication required");
    error.status = 401;
    next(error);
    return;
  }

  next();
}
