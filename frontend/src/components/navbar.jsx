
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Recycle } from "lucide-react";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        <Recycle size={27} />
        <span>ReUseHub</span>
      </Link>

      <div className="nav-links">
        <Link to="/dashboard" className="nav-dashboard">
          Dashboard
        </Link>

        <button className="logout-btn" onClick={logout}>
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
