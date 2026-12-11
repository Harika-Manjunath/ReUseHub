
import { useState, useEffect, useCallback } from "react";
import Navbar from "../components/navbar";
import { DonorCharts, OrganizationCharts } from "../components/DashboardCharts";
import API from "../services/api";
import "./Dashboard.css";

function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  const [needs, setNeeds] = useState([]);
  const [donations, setDonations] = useState([]);
  const [organizationNeeds, setOrganizationNeeds] = useState([]);
  const [impactStats, setImpactStats] = useState(null);
  const [needSearch, setNeedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [selectedNeed, setSelectedNeed] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    organizationName: ""
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showNeedForm, setShowNeedForm] = useState(false);
  const [activeSection, setActiveSection] = useState("needs");
  const [loading, setLoading] = useState(false);
  const [needsLoading, setNeedsLoading] = useState(false);
  const [donationsLoading, setDonationsLoading] = useState(false);
  const [error, setError] = useState("");

  const headers = {
    Authorization: `Bearer ${token}`
  };

  const [needForm, setNeedForm] = useState({
    itemName: "",
    category: "Books",
    quantity: "",
    description: "",
    priority: "Medium"
  });

  const fetchNeeds = useCallback(async () => {
    try {
      setNeedsLoading(true);
      setError("");

      if (user?.role === "organization") {
        const response = await API.get("/needs/organization", { headers });
        setOrganizationNeeds(response.data);
      } else {
        const response = await API.get("/needs", { headers });
        setNeeds(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load available needs.");
    } finally {
      setNeedsLoading(false);
    }
  }, [token, user?.role]);

  const fetchDonations = useCallback(async () => {
    try {
      setDonationsLoading(true);

      const endpoint =
        user?.role === "organization"
          ? "/donations/organization"
          : "/donations/my";

      const response = await API.get(endpoint, { headers });
      setDonations(response.data);
      const statsResponse = await API.get("/donations/stats", { headers });
      setImpactStats(statsResponse.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load donations.");
    } finally {
      setDonationsLoading(false);
    }
  }, [token, user?.role]);

  const fetchImpactStats = useCallback(async () => {
    try {
      const response = await API.get("/donations/stats", { headers });
      setImpactStats(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load impact statistics.");
    }
  }, [token]);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await API.get("/auth/profile", { headers });
      setProfileForm({
        name: response.data.name || "",
        email: response.data.email || "",
        phone: response.data.phone || "",
        address: response.data.address || "",
        organizationName: response.data.organizationName || ""
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load profile.");
    }
  }, [token]);

  useEffect(() => {
    if (!user || !token) {
      window.location.href = "/login";
      return;
    }

    const loadDashboard = async () => {
      if (user.role === "donor" || user.role === "organization") {
        await fetchNeeds();
      }
      await fetchDonations();
      await fetchImpactStats();
      await fetchProfile();
    };

    void loadDashboard();
  }, [user?.role, token, fetchNeeds, fetchDonations, fetchImpactStats, fetchProfile]);

  if (!user) return null;

  const remaining = (item) =>
    item.remainingQuantity ?? item.quantity;

  const filteredNeeds = needs.filter((item) => {
    const matchesSearch = item.itemName
      .toLowerCase()
      .includes(needSearch.trim().toLowerCase());
    const matchesCategory = !categoryFilter || item.category === categoryFilter;
    const matchesPriority = !priorityFilter || item.priority === priorityFilter;
    const matchesAvailability =
      !availabilityFilter ||
      (availabilityFilter === "Available"
        ? remaining(item) > 0
        : remaining(item) <= 0);

    return matchesSearch && matchesCategory && matchesPriority && matchesAvailability;
  });

  // ORGANIZATION POSTS A NEED
  const handleNeedSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await API.post(
        "/needs",
        {
          ...needForm,
          quantity: Number(needForm.quantity)
        },
        { headers }
      );

      alert(response.data.message);

      setNeedForm({
        itemName: "",
        category: "Books",
        quantity: "",
        description: "",
        priority: "Medium"
      });

      setShowNeedForm(false);
      await fetchNeeds();

    } catch (err) {
      alert(err.response?.data?.message || "Unable to post requirement.");
    } finally {
      setLoading(false);
    }
  };

  // DONOR OFFERS ITEMS FOR A NEED
  const handleOfferSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const data = new FormData(e.target);

      const response = await API.post(
        `/donations/${selectedNeed._id}/offer`,
        {
          quantity: Number(data.get("quantity")),
          message: data.get("message"),
          location: data.get("location")
        },
        { headers }
      );

      alert(
        `${response.data.message}\nRemaining quantity: ${response.data.remainingQuantity}`
      );

      setSelectedNeed(null);
      await fetchNeeds();
      await fetchDonations();

    } catch (err) {
      alert(err.response?.data?.message || "Unable to submit offer.");
      await fetchNeeds();
    } finally {
      setLoading(false);
    }
  };

  // DONOR MARKS AN ACCEPTED DONATION AS COMPLETED
  const markDonationCompleted = async (id) => {
    if (!window.confirm("Have you completed this donation?")) return;

    try {
      setLoading(true);

      const response = await API.patch(
        `/donations/${id}/status`,
        { status: "Completed" },
        { headers }
      );

      alert(response.data.message || "Donation marked as completed!");
      await fetchDonations();

    } catch (err) {
      alert(err.response?.data?.message || "Unable to update donation.");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      const response = await API.put("/auth/profile", profileForm, { headers });
      const updatedUser = response.data.user;

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          name: updatedUser.name,
          email: updatedUser.email,
          organizationName: updatedUser.organizationName,
          isVerified: updatedUser.isVerified
        })
      );

      setProfileForm({
        name: updatedUser.name || "",
        email: updatedUser.email || "",
        phone: updatedUser.phone || "",
        address: updatedUser.address || "",
        organizationName: updatedUser.organizationName || ""
      });

      alert(response.data.message);
      window.location.reload();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert("New password and confirmation do not match.");
      return;
    }

    try {
      setLoading(true);
      const response = await API.put(
        "/auth/change-password",
        {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        },
        { headers }
      );
      alert(response.data.message);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
    } catch (err) {
      alert(err.response?.data?.message || "Unable to change password.");
    } finally {
      setLoading(false);
    }
  };

  // ORGANIZATION ACCEPTS OR REJECTS AN OFFER
  const updateOffer = async (id, status) => {
    if (!window.confirm(`Are you sure you want to ${status.toLowerCase()} this offer?`)) {
      return;
    }

    try {
      setLoading(true);

      const response = await API.patch(
        `/donations/${id}/offer-status`,
        { status },
        { headers }
      );

      alert(response.data.message);

      await fetchDonations();
      await fetchNeeds();

    } catch (err) {
      alert(err.response?.data?.message || "Unable to update offer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <Navbar />

      <main className="dashboard-content">

        <section className="welcome-section">
          <div>
            <p className="eyebrow">REUSEHUB</p>
            <h1>
              Welcome, {
                user.role === "organization"
                  ? user.organizationName || user.name
                  : user.name
              }!
            </h1>

            <p className="subtitle">
              {user.role === "donor"
                ? "Make a difference by donating items that organizations actually need."
                : "Manage your requirements and connect with donors."}
            </p>
          </div>
        </section>

        {/* DONOR DASHBOARD */}
        {user.role === "donor" && (
          <>
            <section className="dashboard-grid">
              <div className="dash-card">
                <h3>Available Needs</h3>
                <p>Explore requirements posted by organizations.</p>
                <button onClick={() => {
                  setActiveSection("needs");
                  fetchNeeds();
                }}>
                  View Available Needs
                </button>
              </div>

              <div className="dash-card">
                <h3>My Donations</h3>
                <p>Track your submitted donation offers.</p>
                <button onClick={() => {
                  setActiveSection("donations");
                  fetchDonations();
                }}>
                  View My Donations
                </button>
              </div>

              <div className="dash-card">
                <h3>My Profile</h3>
                <p>{user.name}</p>
                <span className="profile-role">Donor Account</span>
                <button type="button" onClick={() => setShowProfile(!showProfile)}>
                  {showProfile ? "Close Profile" : "Manage Profile"}
                </button>
              </div>
            </section>

            {showProfile && (
              <section className="form-panel">
                <h2>Account Management</h2>
                <form onSubmit={handleProfileSubmit}>
                  <label>Name</label>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />

                  <label>Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    required
                  />

                  {user.role === "organization" && (
                    <>
                      <label>Organization Name</label>
                      <input
                        value={profileForm.organizationName}
                        onChange={(e) => setProfileForm({
                          ...profileForm,
                          organizationName: e.target.value
                        })}
                        required
                      />
                    </>
                  )}

                  <label>Phone Number</label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />

                  <label>Address</label>
                  <textarea
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? "Saving..." : "Save Profile"}
                  </button>
                </form>

                <h2>Change Password</h2>
                <form onSubmit={handlePasswordSubmit}>
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      currentPassword: e.target.value
                    })}
                    required
                  />

                  <label>New Password</label>
                  <input
                    type="password"
                    minLength="6"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      newPassword: e.target.value
                    })}
                    required
                  />

                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    minLength="6"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      confirmPassword: e.target.value
                    })}
                    required
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? "Updating..." : "Change Password"}
                  </button>
                </form>
              </section>
            )}

            {impactStats && (
              <section className="dashboard-grid impact-grid">
                <div className="dash-card"><h3>Quantity Donated</h3><p>{impactStats.totalQuantityDonated}</p></div>
                <div className="dash-card"><h3>Offers Submitted</h3><p>{impactStats.offersSubmitted}</p></div>
                <div className="dash-card"><h3>Accepted</h3><p>{impactStats.acceptedDonations}</p></div>
                <div className="dash-card"><h3>Completed</h3><p>{impactStats.completedDonations}</p></div>
                <div className="dash-card"><h3>Organizations Supported</h3><p>{impactStats.organizationsSupported}</p></div>
              </section>
            )}

            <DonorCharts
              donations={donations}
              loading={donationsLoading}
            />

            {/* AVAILABLE NEEDS ALWAYS SHOWN BY DEFAULT */}
            {activeSection === "needs" && (
              <section className="section-panel">
                <div className="section-heading">
                  <div>
                    <h2>Available Needs</h2>
                    <p>These are the resources organizations currently require.</p>
                  </div>

                  <button className="refresh-btn" onClick={fetchNeeds}>
                    Refresh
                  </button>
                </div>

                <div className="need-filters">
                  <input
                    type="search"
                    value={needSearch}
                    onChange={(e) => setNeedSearch(e.target.value)}
                    placeholder="Search by item name"
                  />
                  <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                    <option value="">All Categories</option>
                    <option>Books</option>
                    <option>Clothing</option>
                    <option>Food</option>
                    <option>Furniture</option>
                    <option>Electronics</option>
                    <option>School Supplies</option>
                    <option>Other</option>
                  </select>
                  <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                    <option value="">All Priorities</option>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                  <select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
                    <option value="">All Availability</option>
                    <option value="Available">Available</option>
                    <option value="Fulfilled">Fulfilled</option>
                  </select>
                  <button
                    type="button"
                    className="refresh-btn"
                    onClick={() => {
                      setNeedSearch("");
                      setCategoryFilter("");
                      setPriorityFilter("");
                      setAvailabilityFilter("");
                    }}
                  >
                    Clear Filters
                  </button>
                </div>

                {needsLoading && <p className="loading-message">Loading available needs...</p>}

                {error && <p className="error-message">{error}</p>}

                {!needsLoading && filteredNeeds.length === 0 && !error && (
                  <div className="empty-message">
                    <h3>No available needs right now</h3>
                    <p>Organizations haven't posted any open requirements yet.</p>
                  </div>
                )}

                <div className="needs-grid">
                  {filteredNeeds.map((item) => (
                    <article className="need-card" key={item._id}>
                      <span className={`priority ${(item.priority || "Medium").toLowerCase()}`}>
                        {item.priority || "Medium"} Priority
                      </span>

                      <h3>{item.itemName}</h3>

                      <p><strong>Category:</strong> {item.category}</p>
                      <p><strong>Organization:</strong> {item.organizationName}</p>
                      <p><strong>Originally Needed:</strong> {item.quantity}</p>

                      <p className="remaining-quantity">
                        Still Required: {remaining(item)}
                      </p>

                      <p>{item.description}</p>

                      <button
                        className="open-need-btn"
                        disabled={remaining(item) <= 0}
                        onClick={() => setSelectedNeed(item)}
                      >
                        Open
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            
{/* MY DONATIONS */}
{activeSection === "donations" && (
  <section className="section-panel">
    <div className="section-heading">
      <div>
        <h2>My Donations</h2>
        <p>Track every contribution from submission to completion.</p>
      </div>

      <button className="refresh-btn" onClick={fetchDonations}>
        Refresh
      </button>
    </div>

    {donationsLoading && <p>Loading donations...</p>}

    {!donationsLoading && donations.length === 0 && (
      <div className="empty-message">
        <h3>No donations yet</h3>
        <p>Your submitted donation offers will appear here.</p>
      </div>
    )}

    <div className="needs-grid">
      {donations.map((item) => {
        const status = item.status || "Offered";

        const steps = [
          { key: "Offered", label: "Submitted" },
          { key: "Accepted", label: "Accepted" },
          { key: "Completed", label: "Completed" }
        ];

        const currentStep = steps.findIndex(
          (step) => step.key === status
        );

        return (
          <article className="need-card tracking-card" key={item._id}>
            <div className="tracking-top">
              <span className={`status-badge status-${status.toLowerCase()}`}>
                {status}
              </span>

              <span className="tracking-date">
                {item.createdAt
                  ? new Date(item.createdAt).toLocaleDateString()
                  : ""}
              </span>
            </div>

            <h3>{item.itemName}</h3>

            <p><strong>Quantity:</strong> {item.quantity}</p>
            <p><strong>Category:</strong> {item.category}</p>
            <p>
              <strong>Organization:</strong>{" "}
              {item.need?.organizationName ||
                item.organizationName ||
                "Organization"}
            </p>
            <p><strong>Location:</strong> {item.location || "Not provided"}</p>

            {item.message && (
              <p><strong>Your message:</strong> {item.message}</p>
            )}

            <div className="tracking-progress">
              <h4>Donation Progress</h4>

              {status === "Rejected" ? (
                <div className="rejected-message">
                  <span>✕</span>
                  <p>This donation offer was rejected.</p>
                </div>
              ) : (
                <div className="tracking-steps">
                  {steps.map((step, index) => (
                    <div
                      className={`tracking-step ${
                        currentStep >= index ? "step-done" : ""
                      }`}
                      key={step.key}
                    >
                      <div className="step-circle">
                        {currentStep >= index ? "✓" : index + 1}
                      </div>
                      <span>{step.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {status === "Accepted" && (
              <button
                className="complete-donation-btn"
                disabled={loading}
                onClick={() => markDonationCompleted(item._id)}
              >
                {loading ? "Updating..." : "Mark as Completed"}
              </button>
            )}

            {status === "Completed" && (
              <p className="completed-message">
                ✓ Thank you! This donation is completed.
              </p>
            )}
          </article>
        );
      })}
    </div>
  </section>
)}


            {/* DONATION OFFER FORM */}
            {selectedNeed && (
              <section className="form-panel">
                <h2>Offer Donation</h2>

                <div className="selected-need">
                  <p><strong>Item:</strong> {selectedNeed.itemName}</p>
                  <p><strong>Organization:</strong> {selectedNeed.organizationName}</p>
                  <p><strong>Originally Needed:</strong> {selectedNeed.quantity}</p>
                  <p><strong>Still Required:</strong> {remaining(selectedNeed)}</p>
                </div>

                <form onSubmit={handleOfferSubmit}>
                  <label>Quantity You Can Donate</label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    max={remaining(selectedNeed)}
                    required
                  />

                  <label>Message</label>
                  <textarea name="message" placeholder="Write a message" />

                  <label>Your Location</label>
                  <input name="location" placeholder="Enter your location" />

                  <button type="submit" disabled={loading}>
                    {loading ? "Submitting..." : "Submit Donation Offer"}
                  </button>

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => setSelectedNeed(null)}
                  >
                    Cancel
                  </button>
                </form>
              </section>
            )}
          </>
        )}

        {/* ORGANIZATION DASHBOARD */}
        {user.role === "organization" && (
          <>
            {!user.isVerified && (
              <div className="verification-message">
                Your organization account is awaiting admin verification.
              </div>
            )}

            <section className="dashboard-grid">
              <div className="dash-card">
                <h3>Post a Need</h3>
                <p>Post a requirement for resources.</p>
                <button onClick={() => setShowNeedForm(!showNeedForm)}>
                  {showNeedForm ? "Close Form" : "Post a Need"}
                </button>
              </div>

              <div className="dash-card">
                <h3>Received Donations</h3>
                <p>View offers submitted by donors.</p>
                <button onClick={fetchDonations}>Refresh Offers</button>
              </div>

              <div className="dash-card">
                <h3>Organization Profile</h3>
                <p>{user.organizationName || user.name}</p>
                <span className="profile-role">Organization Account</span>
                <button type="button" onClick={() => setShowProfile(!showProfile)}>
                  {showProfile ? "Close Profile" : "Manage Profile"}
                </button>
              </div>
            </section>

            {showProfile && (
              <section className="form-panel">
                <h2>Account Management</h2>
                <form onSubmit={handleProfileSubmit}>
                  <label>Name</label>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />

                  <label>Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    required
                  />

                  <label>Organization Name</label>
                  <input
                    value={profileForm.organizationName}
                    onChange={(e) => setProfileForm({
                      ...profileForm,
                      organizationName: e.target.value
                    })}
                    required
                  />

                  <label>Phone Number</label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />

                  <label>Address</label>
                  <textarea
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? "Saving..." : "Save Profile"}
                  </button>
                </form>

                <h2>Change Password</h2>
                <form onSubmit={handlePasswordSubmit}>
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      currentPassword: e.target.value
                    })}
                    required
                  />

                  <label>New Password</label>
                  <input
                    type="password"
                    minLength="6"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      newPassword: e.target.value
                    })}
                    required
                  />

                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    minLength="6"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({
                      ...passwordForm,
                      confirmPassword: e.target.value
                    })}
                    required
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? "Updating..." : "Change Password"}
                  </button>
                </form>
              </section>
            )}

            {impactStats && (
              <section className="dashboard-grid impact-grid">
                <div className="dash-card"><h3>Requirements Posted</h3><p>{impactStats.requirementsPosted}</p></div>
                <div className="dash-card"><h3>Quantity Requested</h3><p>{impactStats.totalQuantityRequested}</p></div>
                <div className="dash-card"><h3>Quantity Received</h3><p>{impactStats.totalQuantityReceived}</p></div>
                <div className="dash-card"><h3>Fulfilled Requirements</h3><p>{impactStats.fulfilledRequirements}</p></div>
                <div className="dash-card"><h3>Unique Donors</h3><p>{impactStats.uniqueDonors}</p></div>
              </section>
            )}

            <OrganizationCharts
              needs={organizationNeeds}
              donations={donations}
              loading={donationsLoading || needsLoading}
            />

            {showNeedForm && (
              <section className="form-panel">
                <h2>Post a Resource Requirement</h2>

                <form onSubmit={handleNeedSubmit}>
                  <label>Item Name</label>
                  <input
                    value={needForm.itemName}
                    onChange={(e) => setNeedForm({ ...needForm, itemName: e.target.value })}
                    placeholder="Example: Notebooks"
                    required
                  />

                  <label>Category</label>
                  <select
                    value={needForm.category}
                    onChange={(e) => setNeedForm({ ...needForm, category: e.target.value })}
                  >
                    <option>Books</option>
                    <option>Clothing</option>
                    <option>Food</option>
                    <option>Furniture</option>
                    <option>Electronics</option>
                    <option>School Supplies</option>
                    <option>Other</option>
                  </select>

                  <label>Quantity Required</label>
                  <input
                    type="number"
                    min="1"
                    value={needForm.quantity}
                    onChange={(e) => setNeedForm({ ...needForm, quantity: e.target.value })}
                    placeholder="Enter quantity"
                    required
                  />

                  <label>Description</label>
                  <textarea
                    value={needForm.description}
                    onChange={(e) => setNeedForm({ ...needForm, description: e.target.value })}
                    placeholder="Describe your requirement"
                    required
                  />

                  <label>Priority</label>
                  <select
                    value={needForm.priority}
                    onChange={(e) => setNeedForm({ ...needForm, priority: e.target.value })}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>

                  <button type="submit" disabled={loading}>
                    {loading ? "Submitting..." : "Submit Requirement"}
                  </button>
                </form>
              </section>
            )}

            {organizationNeeds.length > 0 && (
              <section className="section-panel">
                <div className="section-heading">
                  <div>
                    <h2>My Requirements</h2>
                    <p>Track original, received, and remaining quantities.</p>
                  </div>
                  <button className="refresh-btn" onClick={fetchNeeds}>Refresh</button>
                </div>
                <div className="needs-grid">
                  {organizationNeeds.map((item) => (
                    <article className="need-card" key={item._id}>
                      <span className={`status-badge status-${(item.status || "Open").toLowerCase()}`}>
                        {item.status}
                      </span>
                      <h3>{item.itemName}</h3>
                      <p><strong>Original Quantity:</strong> {item.quantity}</p>
                      <p><strong>Received Quantity:</strong> {item.receivedQuantity || 0}</p>
                      <p className="remaining-quantity">
                        <strong>Remaining Quantity:</strong> {item.remainingQuantity ?? item.quantity}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section className="section-panel">
              <div className="section-heading">
                <div>
                  <h2>Received Donation Offers</h2>
                  <p>Review the offers made for your requirements.</p>
                </div>

                <button className="refresh-btn" onClick={fetchDonations}>
                  Refresh
                </button>
              </div>

              {donationsLoading && <p>Loading offers...</p>}

              {!donationsLoading && donations.length === 0 && (
                <div className="empty-message">
                  No donation offers received yet.
                </div>
              )}

              <div className="needs-grid">
                {donations.map((item) => (
                  <article className="need-card" key={item._id}>
                    <span className="status-badge">{item.status}</span>
                    <h3>{item.itemName}</h3>
                    <p><strong>Donor:</strong> {item.donorName || item.donor?.name}</p>
                    <p><strong>Quantity Offered:</strong> {item.quantity}</p>
                    <p><strong>Location:</strong> {item.location || "Not provided"}</p>
                    <p>{item.message || item.description}</p>

                    {item.status === "Offered" && (
                      <div className="action-buttons">
                        <button
                          className="accept-btn"
                          disabled={loading}
                          onClick={() => updateOffer(item._id, "Accepted")}
                        >
                          Accept
                        </button>

                        <button
                          className="reject-btn"
                          disabled={loading}
                          onClick={() => updateOffer(item._id, "Rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

      </main>

      <footer className="dashboard-footer">
        <h3>ReUseHub</h3>
        <p>Donate what is needed. Make every contribution count.</p>
        <span>© {new Date().getFullYear()} ReUseHub. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default Dashboard;
