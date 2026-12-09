import { useState } from "react";

function Login({ onRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();

    if (!email.trim()) {
      alert("Please enter your email address.");
      return;
    }

    if (!password.trim()) {
      alert("Please enter your password.");
      return;
    }

    console.log("Login Details:", {
      email,
      password,
      rememberMe,
    });

    alert("Login successful!");
  };

  return (
    <div className="auth-page">

      {/* Background */}
      <div className="auth-background"></div>

      {/* Decorative spheres */}
      <div className="sphere sphere-top"></div>
      <div className="sphere sphere-left"></div>
      <div className="sphere sphere-right"></div>

      {/* Background glow */}
      <div className="background-glow glow-left"></div>
      <div className="background-glow glow-right"></div>

      {/* Login Card */}
      <div className="glass-card login-card">

        <h1>LOGIN</h1>

        <form onSubmit={handleLogin}>

          {/* Email */}
          <div className="form-group">

            <label htmlFor="login-email">
              Email address
            </label>

            <input
              id="login-email"
              type="email"
              placeholder=""
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />

          </div>

          {/* Password */}
          <div className="form-group">

            <label htmlFor="login-password">
              Password
            </label>

            <div className="password-wrapper">

              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label="Show password"
              >
                {showPassword ? "◉" : "◌"}
              </button>

            </div>

          </div>

          {/* Options */}
          <div className="login-options">

            <label className="remember-me">

              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) =>
                  setRememberMe(e.target.checked)
                }
              />

              <span>Remember me</span>

            </label>

            <button
              type="button"
              className="forgot-button"
              onClick={() =>
                alert("Forgot password feature coming soon.")
              }
            >
              Forgot password?
            </button>

          </div>

          {/* Login Button */}
          <button
            type="submit"
            className="primary-button"
          >
            SIGN IN
          </button>

        </form>

        {/* Register */}
        <div className="switch-text">

          <span>
            Don't have an account?
          </span>

          <button
            type="button"
            className="switch-button"
            onClick={onRegister}
          >
            Register
          </button>

        </div>

      </div>

    </div>
  );
}

export default Login;