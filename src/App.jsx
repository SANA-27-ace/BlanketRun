import { useState } from "react";
import "./App.css";

function App() {
  const [users, setUsers] = useState([]);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("giver");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [page, setPage] = useState("dashboard");
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [notice, setNotice] = useState("");

  const [itemType, setItemType] = useState("Blankets");
  const [quantity, setQuantity] = useState("1");
  const [details, setDetails] = useState("");
  const [photo, setPhoto] = useState("");
  const [location, setLocation] = useState("");

  function notify(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  }

  function register(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (users.some((u) => u.email === cleanEmail)) {
      notify("An account with this email already exists.");
      return;
    }

    const newUser = {
      name: name.trim(),
      email: cleanEmail,
      password,
      role,
    };

    setUsers((old) => [...old, newUser]);
    setUser(newUser);
    setPage("dashboard");
    notify("Your account has been created!");
  }

  function login(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    const found = users.find(
      (u) =>
        u.email === cleanEmail &&
        u.password === password &&
        u.role === role
    );

    if (!found) {
      notify("Account not found. Register first or check your details.");
      return;
    }

    setUser(found);
    setPage("dashboard");
  }

  function logout() {
    setUser(null);
    setEmail("");
    setPassword("");
    setName("");
    setLocation("");
    setPage("dashboard");
  }

  function addDonation(e) {
    e.preventDefault();

    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || !details.trim() || !location.trim()) {
      notify("Please enter a valid quantity, item details and pickup location.");
      return;
    }

    const donation = {
      id: Date.now(),
      ownerEmail: user.email,
      giver: user.name,
      type: itemType,
      quantity: Number(quantity),
      details: details.trim(),
      photo,
      pickupLocation: location.trim(),
      status: "Available",
    };

    setDonations((old) => [donation, ...old]);
    setDetails("");
    setQuantity("1");
    setPhoto("");
    setLocation("");
    setPage("donations");
    notify("Your donation has been listed. Thank you!");
  }

  function addRequest(e) {
    e.preventDefault();

    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || !details.trim() || !location.trim()) {
      notify("Please enter a valid quantity, request details and delivery location.");
      return;
    }

    const request = {
      id: Date.now(),
      ownerEmail: user.email,
      taker: user.name,
      type: itemType,
      quantity: Number(quantity),
      details: details.trim(),
      deliveryLocation: location.trim(),
      status: "Pending",
    };

    setRequests((old) => [request, ...old]);
    setDetails("");
    setQuantity("1");
    setLocation("");
    setPage("requests");
    notify("Your request has been submitted.");
  }

  // Logged-in user's own records
  const myDonations = donations.filter(
    (d) => d.ownerEmail === user?.email
  );

  const myRequests = requests.filter(
    (r) => r.ownerEmail === user?.email
  );

  // All active requests for donors to browse
  const allActiveRequests = requests.filter(
    (r) => r.status === "Pending"
  );

  // Donor's available donations
  const myAvailableDonations = myDonations.filter(
    (d) => d.status === "Available"
  );

  // Requests matching the donor's available donations
  const matchingRequests = allActiveRequests.filter((request) =>
    myAvailableDonations.some(
      (donation) => donation.type === request.type
    )
  );

  // Donations matching recipient's pending requests
  const matchingDonations = donations.filter(
    (donation) =>
      donation.status === "Available" &&
      myRequests.some(
        (request) =>
          request.type === donation.type &&
          request.status === "Pending"
      )
  );

  // Confirmed matches for each account
  const donorMatches = deliveries.filter(
    (d) => d.donorEmail === user?.email
  );

  const recipientMatches = deliveries.filter(
    (d) => d.recipientEmail === user?.email
  );

  // Matches accepted by donors, waiting for a volunteer
  const waitingDeliveries = deliveries.filter(
    (d) => d.status === "Waiting for volunteer"
  );

  // Deliveries accepted by this volunteer
  const myDeliveries = deliveries.filter(
    (d) => d.volunteerEmail === user?.email
  );

  // Donor accepts a matching request
  
async function acceptRequest(request) {
  const donation = myAvailableDonations.find(
    (d) => d.type === request.type
  );

  if (!donation) {
    notify("You don't have an available donation matching this request.");
    return;
  }

  let lambdaConfirmed = false;

  try {
    const response = await fetch("http://127.0.0.1:3000/match", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        donations,
        requests,
      }),
    });

    if (!response.ok) {
      throw new Error("Local Lambda API unavailable.");
    }

    const result = await response.json();

    const confirmedMatch = result.matches?.some(
      (match) =>
        match.donationId === donation.id &&
        match.requestId === request.id
    );

    if (!confirmedMatch) {
      notify("The matching service could not confirm this match.");
      return;
    }

    lambdaConfirmed = true;
  } catch (error) {
    console.warn(
      "Local AWS Lambda unavailable. Using frontend matching.",
      error
    );
  }

  const requestStillPending = requests.some(
    (r) => r.id === request.id && r.status === "Pending"
  );

  const donationStillAvailable = donations.some(
    (d) => d.id === donation.id && d.status === "Available"
  );

  if (!requestStillPending || !donationStillAvailable) {
    notify("This request or donation has already been matched.");
    return;
  }

  const match = {
    id: Date.now(),
    donationId: donation.id,
    requestId: request.id,
    donorEmail: donation.ownerEmail,
    recipientEmail: request.ownerEmail,
    volunteerEmail: null,
    giver: donation.giver,
    taker: request.taker,
    type: donation.type,
    quantity: Math.min(donation.quantity, request.quantity),
    details: donation.details,
    requestDetails: request.details,
    pickupLocation: donation.pickupLocation,
    deliveryLocation: request.deliveryLocation,
    status: "Waiting for volunteer",
  };

  setDeliveries((old) => [match, ...old]);

  setDonations((old) =>
    old.map((d) =>
      d.id === donation.id
        ? { ...d, status: "Matched" }
        : d
    )
  );

  setRequests((old) =>
    old.map((r) =>
      r.id === request.id
        ? { ...r, status: "Matched" }
        : r
    )
  );

  notify(
    lambdaConfirmed
      ? "Request accepted through AWS Lambda!"
      : "Request accepted successfully!"
  );
}


  // Volunteer accepts a donor-confirmed delivery
  function acceptDelivery(delivery) {
    const stillWaiting = deliveries.some(
      (d) =>
        d.id === delivery.id &&
        d.status === "Waiting for volunteer"
    );

    if (!stillWaiting) {
      notify("This delivery has already been accepted.");
      return;
    }

    setDeliveries((old) =>
      old.map((d) =>
        d.id === delivery.id
          ? {
              ...d,
              volunteerEmail: user.email,
              status: "Volunteer assigned",
            }
          : d
      )
    );

    notify("Delivery accepted! You are assigned to this delivery.");
  }

  function markDelivered(id) {
    const delivery = deliveries.find((d) => d.id === id);

    if (!delivery || delivery.volunteerEmail !== user?.email) {
      notify("Only the assigned volunteer can complete this delivery.");
      return;
    }

    setDeliveries((old) =>
      old.map((d) =>
        d.id === id
          ? { ...d, status: "Delivered" }
          : d
      )
    );

    setDonations((old) =>
      old.map((d) =>
        d.id === delivery.donationId
          ? { ...d, status: "Delivered" }
          : d
      )
    );

    setRequests((old) =>
      old.map((r) =>
        r.id === delivery.requestId
          ? { ...r, status: "Delivered" }
          : r
      )
    );

    notify("Delivery completed! Thank you for helping.");
  }

  const roleTitle =
    user?.role === "giver"
      ? "Donor"
      : user?.role === "taker"
      ? "Recipient"
      : "Delivery Volunteer";

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-brand">
          <div className="brand-mark">❄</div>
          <h1>BlanketRun</h1>
          <p>Warmth shared. Hope delivered.</p>
        </div>

        <div className="auth-card">
          <span className="eyebrow">WINTER RELIEF, TOGETHER</span>
          <h2>{mode === "login" ? "Welcome back" : "Join BlanketRun"}</h2>

          <p className="muted">
            {mode === "login"
              ? "Sign in to continue making a difference."
              : "Create an account and help bring warmth to someone."}
          </p>

          <div className="role-picker">
            {["giver", "taker", "delivery"].map((r) => (
              <button
                key={r}
                className={role === r ? "role-option selected" : "role-option"}
                onClick={() => setRole(r)}
                type="button"
              >
                {r === "giver"
                  ? "💛 Donor"
                  : r === "taker"
                  ? "🏠 Recipient"
                  : "🚚 Volunteer"}
              </button>
            ))}
          </div>

          <form onSubmit={mode === "login" ? login : register}>
            {mode === "register" && (
              <label>
                Full name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </label>

            <button className="primary-btn full" type="submit">
              {mode === "login" ? "Sign in" : "Create account"} →
            </button>
          </form>

          <p className="switch-auth">
            {mode === "login"
              ? "New to BlanketRun?"
              : "Already have an account?"}{" "}
            <button
              onClick={() =>
                setMode(mode === "login" ? "register" : "login")
              }
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>

          <p className="auth-note">
            A charity platform. No payments. Just kindness.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="side-brand">
          <div className="brand-mark small">❄</div>
          <div>
            <strong>BlanketRun</strong>
            <small>WINTER RELIEF</small>
          </div>
        </div>

        <div className="side-profile">
          <div className="avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{user.name}</strong>
            <small>{roleTitle}</small>
          </div>
        </div>

        <span className="nav-label">MENU</span>

        <button
          className={page === "dashboard" ? "nav-link active" : "nav-link"}
          onClick={() => setPage("dashboard")}
        >
          ⌂ <span>Dashboard</span>
        </button>

        {user.role === "giver" && (
          <>
            <button
              className={page === "donate" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("donate")}
            >
              ＋ <span>Donate items</span>
            </button>

            <button
              className={page === "donations" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("donations")}
            >
              ▤ <span>My donations</span>
            </button>

            <button
              className={page === "allRequests" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("allRequests")}
            >
              ◉ <span>All requests</span>
            </button>

            <button
              className={page === "matchingRequests" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("matchingRequests")}
            >
              ♡ <span>Matching requests</span>
            </button>

            <button
              className={page === "matches" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("matches")}
            >
              ✓ <span>My matches</span>
            </button>
          </>
        )}

        {user.role === "taker" && (
          <>
            <button
              className={page === "request" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("request")}
            >
              ＋ <span>Request items</span>
            </button>

            <button
              className={page === "requests" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("requests")}
            >
              ▤ <span>My requests</span>
            </button>

            <button
              className={page === "availableDonations" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("availableDonations")}
            >
              🎁 <span>Available donations</span>
            </button>

            <button
              className={page === "matches" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("matches")}
            >
              ♡ <span>My matches</span>
            </button>
          </>
        )}

        {user.role === "delivery" && (
          <>
            <button
              className={page === "available" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("available")}
            >
              ⌖ <span>Available deliveries</span>
            </button>

            <button
              className={page === "deliveries" ? "nav-link active" : "nav-link"}
              onClick={() => setPage("deliveries")}
            >
              ▣ <span>My deliveries</span>
            </button>
          </>
        )}

        <button
          className={page === "profile" ? "nav-link active" : "nav-link"}
          onClick={() => setPage("profile")}
        >
          ◉ <span>My profile</span>
        </button>

        <div className="side-bottom">
          <div className="kindness-card">
            “Small acts of kindness can make a big difference.”
          </div>
          <button className="nav-link logout" onClick={logout}>
            ↪ <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">BLANKETRUN COMMUNITY</span>
            <h1>
              {page === "dashboard"
                ? `Hello, ${user.name.split(" ")[0]} 👋`
                : pageTitle(page)}
            </h1>
          </div>
          <div className="top-user">
            <span className="status-dot"></span> {roleTitle} account
          </div>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {page === "dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="banner-tag">SHARE THE WARMTH</span>
                <h2>
                  {user.role === "giver"
                    ? "Your kindness keeps someone warm."
                    : user.role === "taker"
                    ? "You are not alone this winter."
                    : "Every delivery brings hope closer."}
                </h2>
                <p>
                  {user.role === "giver"
                    ? "A blanket or a warm jacket can change someone's winter."
                    : user.role === "taker"
                    ? "Find the winter essentials you need, with care and dignity."
                    : "Help connect generous hearts with people who need warmth."}
                </p>
              </div>
              <div className="banner-art">
                ❄️<span>🧣</span>
              </div>
            </section>

            <section className="stats-grid">
              {user.role === "giver" && (
                <>
                  <Stat label="My donations" value={myDonations.length} icon="🎁" />
                  <Stat label="Matching requests" value={matchingRequests.length} icon="🏠" />
                  <Stat label="My matches" value={donorMatches.length} icon="♡" />
                </>
              )}

              {user.role === "taker" && (
                <>
                  <Stat label="My requests" value={myRequests.length} icon="🏠" />
                  <Stat label="Available donations" value={matchingDonations.length} icon="🎁" />
                  <Stat label="My matches" value={recipientMatches.length} icon="♡" />
                </>
              )}

              {user.role === "delivery" && (
                <>
                  <Stat label="Waiting for volunteers" value={waitingDeliveries.length} icon="🚚" />
                  <Stat label="My deliveries" value={myDeliveries.length} icon="📦" />
                  <Stat label="Completed deliveries" value={myDeliveries.filter((d) => d.status === "Delivered").length} icon="✓" />
                </>
              )}
            </section>

            {user.role === "giver" && (
              <section className="panel">
                <PanelHeading
                  title="Make a donation"
                  subtitle="Choose what you would like to share."
                />
                <div className="action-grid">
                  <button
                    className="action-card"
                    onClick={() => {
                      setItemType("Blankets");
                      setPage("donate");
                    }}
                  >
                    🛏️
                    <strong>Donate blankets</strong>
                    <span>Share warmth and comfort</span>
                  </button>
                  <button
                    className="action-card"
                    onClick={() => {
                      setItemType("Clothes");
                      setPage("donate");
                    }}
                  >
                    🧥
                    <strong>Donate winter clothes</strong>
                    <span>Jackets, sweaters and more</span>
                  </button>
                </div>
              </section>
            )}

            {user.role === "taker" && (
              <section className="panel">
                <PanelHeading
                  title="Request winter essentials"
                  subtitle="Tell us what you need. We'll help find a match."
                />
                <div className="action-grid">
                  <button
                    className="action-card"
                    onClick={() => {
                      setItemType("Blankets");
                      setPage("request");
                    }}
                  >
                    🛏️
                    <strong>Request blankets</strong>
                    <span>Ask for warm blankets</span>
                  </button>
                  <button
                    className="action-card"
                    onClick={() => {
                      setItemType("Clothes");
                      setPage("request");
                    }}
                  >
                    🧥
                    <strong>Request winter clothes</strong>
                    <span>Choose the clothing you need</span>
                  </button>
                </div>
              </section>
            )}

            {user.role === "delivery" && (
              <section className="panel">
                <PanelHeading
                  title="Help deliver warmth"
                  subtitle="Choose a donor-confirmed delivery to get started."
                />
                <button
                  className="primary-btn"
                  onClick={() => setPage("available")}
                >
                  View available deliveries →
                </button>
              </section>
            )}
          </>
        )}

        {(page === "donate" || page === "request") && (
          <section className="panel form-panel">
            <PanelHeading
              title={page === "donate" ? "Share a donation" : "Make a request"}
              subtitle={
                page === "donate"
                  ? "Every item you give can make someone's winter warmer."
                  : "Tell us what winter essentials you need."
              }
            />

            <form
              onSubmit={page === "donate" ? addDonation : addRequest}
              className="data-form"
            >
              <label>
                What would you like to {page === "donate" ? "donate" : "request"}?
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                >
                  <option>Blankets</option>
                  <option>Clothes</option>
                </select>
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </label>

              <label>
                {page === "donate" ? "Item details" : "What exactly do you need?"}
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={
                    itemType === "Blankets"
                      ? "E.g. thick, warm blankets..."
                      : "E.g. sweaters, jackets, sizes..."
                  }
                  required
                />
              </label>

              <label>
                {page === "donate" ? "Pickup location" : "Delivery location"}
                <textarea
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={
                    page === "donate"
                      ? "Enter the area or pickup address"
                      : "Enter the area or delivery address"
                  }
                  required
                />
              </label>
              <p className="small-text muted">
                Location details are shared with the assigned delivery volunteer after a donor confirms the match. Use a test address while trying the prototype.
              </p>

              {page === "donate" && (
                <label>
                  Upload item photograph
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setPhoto(e.target.files?.[0]?.name || "")
                    }
                  />
                </label>
              )}

              <button className="primary-btn" type="submit">
                {page === "donate" ? "Publish donation" : "Submit request"} →
              </button>
            </form>
          </section>
        )}

        {page === "donations" && (
          <section className="panel">
            <PanelHeading
              title="My donations"
              subtitle="Only donations you have personally listed."
            />
            <div className="listing-list">
              {myDonations.length === 0 ? (
                <Empty text="You haven't listed any donations yet." />
              ) : (
                myDonations.map((d) => (
                  <DonationCard key={d.id} donation={d} />
                ))
              )}
            </div>
          </section>
        )}

        {(page === "allRequests" || page === "matchingRequests") && (
          <section className="panel">
            <PanelHeading
              title={page === "allRequests" ? "All community requests" : "Matching requests"}
              subtitle={
                page === "allRequests"
                  ? "Browse all active requests from recipients."
                  : "Accept requests that match your available donations."
              }
            />
            <div className="listing-list">
              {(page === "allRequests" ? allActiveRequests : matchingRequests).length === 0 ? (
                <Empty
                  text={
                    page === "allRequests"
                      ? "There are no active requests right now."
                      : "No requests currently match your available donations."
                  }
                />
              ) : (
                (page === "allRequests" ? allActiveRequests : matchingRequests).map((r) => {
                  const matchingDonation = myAvailableDonations.find(
                    (d) => d.type === r.type
                  );

                  return (
                    <div className="listing" key={r.id}>
                      <div className="item-icon">
                        {r.type === "Blankets" ? "🛏️" : "🧥"}
                      </div>
                      <div className="listing-info">
                        <strong>{r.type} · {r.quantity} items</strong>
                        <span>Requested by {r.taker}</span>
                        <small>{r.details}</small>
                      </div>
                      <span className="pill">{r.status}</span>
                      {page === "matchingRequests" && matchingDonation && (
                        <button
                          className="small-btn"
                          onClick={() => acceptRequest(r)}
                        >
                          Accept request
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {page === "requests" && (
          <section className="panel">
            <PanelHeading
              title="My requests"
              subtitle="Only requests submitted from your account."
            />
            <div className="listing-list">
              {myRequests.length === 0 ? (
                <Empty text="You haven't submitted any requests yet." />
              ) : (
                myRequests.map((r) => (
                  <RequestCard key={r.id} request={r} />
                ))
              )}
            </div>
          </section>
        )}

        {page === "availableDonations" && (
          <section className="panel">
            <PanelHeading
              title="Available donations"
              subtitle="Donations matching the item types in your pending requests."
            />
            <div className="listing-list">
              {matchingDonations.length === 0 ? (
                <Empty text="No available donations match your requests yet." />
              ) : (
                matchingDonations.map((d) => (
                  <DonationCard key={d.id} donation={d} />
                ))
              )}
            </div>
          </section>
        )}

        {page === "matches" && (
          <section className="panel">
            <PanelHeading
              title="My matches"
              subtitle="Requests accepted by donors and their delivery progress."
            />
            <div className="listing-list">
              {(user.role === "giver" ? donorMatches : recipientMatches).length === 0 ? (
                <Empty text="You don't have any confirmed matches yet." />
              ) : (
                (user.role === "giver" ? donorMatches : recipientMatches).map((d) => (
                  <DeliveryCard key={d.id} delivery={d} role={user.role} />
                ))
              )}
            </div>
          </section>
        )}

        {page === "available" && (
          <section className="panel">
            <PanelHeading
              title="Available deliveries"
              subtitle="These requests have already been accepted by donors."
            />
            <div className="listing-list">
              {waitingDeliveries.length === 0 ? (
                <Empty text="No donor-confirmed deliveries are waiting for a volunteer." />
              ) : (
                waitingDeliveries.map((d) => (
                  <div className="listing" key={d.id}>
                    <div className="item-icon">
                      {d.type === "Blankets" ? "🛏️" : "🧥"}
                    </div>
                    <div className="listing-info">
                      <strong>{d.type} · {d.quantity} items</strong>
                      <span>Donor: {d.giver} → Recipient: {d.taker}</span>
                      <small>Donation: {d.details}</small>
                      <small>Request: {d.requestDetails}</small>
                      <small>Location details will appear after you accept this delivery.</small>
                    </div>
                    <button
                      className="small-btn"
                      onClick={() => acceptDelivery(d)}
                    >
                      Accept delivery
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {page === "deliveries" && (
          <section className="panel">
            <PanelHeading
              title="My deliveries"
              subtitle="Manage only the deliveries you have accepted."
            />
            <div className="listing-list">
              {myDeliveries.length === 0 ? (
                <Empty text="You haven't accepted a delivery yet." />
              ) : (
                myDeliveries.map((d) => (
                  <div className="listing" key={d.id}>
                    <div className="item-icon">🚚</div>
                    <div className="listing-info">
                      <strong>{d.type} · {d.quantity} items</strong>
                      <span>From {d.giver} → {d.taker}</span>
                      <small>{d.details}</small>
                      <small><strong>Pickup:</strong> {d.pickupLocation || "Not provided"}</small>
                      <small><strong>Delivery:</strong> {d.deliveryLocation || "Not provided"}</small>
                    </div>
                    <span className="pill">{d.status}</span>
                    {d.status !== "Delivered" && (
                      <button
                        className="small-btn"
                        onClick={() => markDelivered(d.id)}
                      >
                        Mark delivered
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {page === "profile" && (
          <section className="panel profile-panel">
            <div className="large-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <h2>{user.name}</h2>
            <p className="muted">{roleTitle}</p>
            <div className="profile-details">
              <p><strong>Email</strong><span>{user.email}</span></p>
              <p><strong>Account type</strong><span>{roleTitle}</span></p>
            </div>
            <p className="small-text muted">
              This prototype keeps account and activity data in the current browser session. Permanent accounts and secure data storage require the backend.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

function pageTitle(page) {
  const titles = {
    donate: "Donate winter essentials",
    request: "Request essentials",
    donations: "My donations",
    allRequests: "All community requests",
    matchingRequests: "Matching requests",
    requests: "My requests",
    availableDonations: "Available donations",
    matches: "My matches",
    available: "Available deliveries",
    deliveries: "My deliveries",
    profile: "My profile",
  };

  return titles[page] || "Dashboard";
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <span>{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </div>
  );
}

function PanelHeading({ title, subtitle }) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function Empty({ text }) {
  return <p className="empty-state">{text}</p>;
}

function DonationCard({ donation }) {
  return (
    <div className="listing">
      <div className="item-icon">
        {donation.type === "Blankets" ? "🛏️" : "🧥"}
      </div>
      <div className="listing-info">
        <strong>{donation.type} · {donation.quantity} items</strong>
        <span>Donated by {donation.giver}</span>
        <small>{donation.details}</small>
      </div>
      <span className="pill">{donation.status}</span>
    </div>
  );
}

function RequestCard({ request }) {
  return (
    <div className="listing">
      <div className="item-icon">
        {request.type === "Blankets" ? "🛏️" : "🧥"}
      </div>
      <div className="listing-info">
        <strong>{request.type} · {request.quantity} items</strong>
        <span>Requested by {request.taker}</span>
        <small>{request.details}</small>
      </div>
      <span className="pill">{request.status}</span>
    </div>
  );
}

function DeliveryCard({ delivery, role }) {
  return (
    <div className="listing">
      <div className="item-icon">🎁</div>
      <div className="listing-info">
        <strong>{delivery.type} · {delivery.quantity} items</strong>
        <span>Donor: {delivery.giver} → Recipient: {delivery.taker}</span>
        <small>Delivery status: {delivery.status}</small>
        {role === "giver" && (
          <small><strong>Pickup location:</strong> {delivery.pickupLocation || "Not provided"}</small>
        )}
        {role === "taker" && (
          <small><strong>Delivery location:</strong> {delivery.deliveryLocation || "Not provided"}</small>
        )}
      </div>
      <span className="pill">{delivery.status}</span>
    </div>
  );
}

export default App;
