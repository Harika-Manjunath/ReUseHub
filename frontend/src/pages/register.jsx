
import { useState } from "react";
import API from "../services/api";
import "./Register.css";
import { Link } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "donor",
    organizationName: "",
    address: ""
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await API.post("/auth/register", form);

      setMessage(response.data.message);

      setForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        role: "donor",
        organizationName: "",
        address: ""
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <div className="register-heading">
          <h1>ReUseHub</h1>
          <p>Give unused items a meaningful second life.</p>
          <h2>Create Your Account</h2>
          <span>Join our community of sharing and caring.</span>
        </div>

        {message && (
          <div className="success-message">{message}</div>
        )}

        {error && (
          <div className="error-message">{error}</div>
        )}

        <form onSubmit={handleSubmit}>

          <label>Register As</label>
          <select
            name="role"
            value={form.role}
            onChange={handleChange}
          >
            <option value="donor">Donor</option>
            <option value="organization">
              Orphanage / NGO
            </option>
          </select>

          <label>
            {form.role === "organization"
              ? "Contact Person Name"
              : "Full Name"}
          </label>
          <input
            type="text"
            name="name"
            placeholder="Enter your name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Minimum 6 characters"
            value={form.password}
            onChange={handleChange}
            minLength="6"
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={handleChange}
          />

          {form.role === "organization" && (
            <>
              <label>Organization Name</label>
              <input
                type="text"
                name="organizationName"
                placeholder="Enter organization name"
                value={form.organizationName}
                onChange={handleChange}
                required
              />

              <label>Organization Address</label>
              <textarea
                name="address"
                placeholder="Enter organization address"
                value={form.address}
                onChange={handleChange}
                required
              />
            </>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="register-footer">
  Already have an account? <Link to="/login">Login here</Link>
</p>

      </div>
    </div>
  );
}

export default Register;
