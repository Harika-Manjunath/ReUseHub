
function PendingVerification() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#f2f7f3",
      fontFamily: "Arial"
    }}>
      <div style={{
        background: "white",
        padding: "35px",
        borderRadius: "15px",
        textAlign: "center"
      }}>
        <h1>ReUseHub</h1>
        <h2>Verification Pending</h2>
        <p>
          {user?.name}, your organization registration
          is waiting for admin approval.
        </p>
        <button onClick={logout}>Logout</button>
      </div>
    </div>
  );
}

export default PendingVerification;
