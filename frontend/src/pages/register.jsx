import { useState } from "react";

function Register({ onLogin }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (!formData.email.trim()) {
      alert("Please enter your email address.");
      return;
    }

    if (!formData.password) {
      alert("Please enter a password.");
      return;
    }

    if (formData.password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    if (!formData.confirmPassword) {
      alert("Please confirm your password.");
      return;
    }

    if (
      formData.password !==
      formData.confirmPassword
    ) {
      alert("Passwords do not match.");
      return;
    }

    console.log("Registration Details:", {
      name: formData.name,
      email: formData.email,
      password: formData.password,
    });

    alert("Registration successful!");

    // After registration, go to login
    onLogin();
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

      {/* Register Card */}
      <div className="glass-card register-card">

        <h1>REGISTER</h1>

        <p className="auth-subtitle">
          Create your account
        </p>

        <form onSubmit={handleRegister}>

          {/* Name */}
          <div className="form-group">

            <label htmlFor="register-name">
              Full name
            </label>

            <input
              id="register-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
            />

          </div>

          {/* Email */}
          <div className="form-group">

            <label htmlFor="register-email">
              Email address
            </label>

            <input
              id="register-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
            />

          </div>

          {/* Password */}
          <div className="form-group">

            <label htmlFor="register-password">
              Password
            </label>

            <div className="password-wrapper">

              <input
                id="register-password"
                name="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? "◉" : "◌"}
              </button>

            </div>

          </div>

          {/* Confirm Password */}
          <div className="form-group">

            <label htmlFor="confirm-password">
              Confirm password
            </label>

            <div className="password-wrapper">

              <input
                id="confirm-password"
                name="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
              >
                {showConfirmPassword ? "◉" : "◌"}
              </button>

            </div>

          </div>

          {/* Register */}
          <button
            type="submit"
            className="primary-button register-button"
          >
            CREATE ACCOUNT
          </button>

        </form>

        {/* Login */}
        <div className="switch-text">

          <span>
            Already have an account?
          </span>

          <button
            type="button"
            className="switch-button"
            onClick={onLogin}
          >
            Login
          </button>

        </div>

      </div>

    </div>
  );
}

export default Register;