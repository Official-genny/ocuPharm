import { useEffect, useState } from "react";
import MedicationDetails from "./MedicationDetails.jsx";
import {
  CoverPage,
  LoginPage,
  SignupPage,
  VerifyEmailPage,
} from "./PortalPages.jsx";
import "./App.css";

function getCurrentPage() {
  const route = window.location.hash.slice(1).split("?")[0];
  return {
    "/login": "login",
    "/signup": "signup",
    "/verify-email": "verify-email",
    "/workspace": "workspace",
  }[route] || "cover";
}

function App() {
  const [currentPage, setCurrentPage] = useState(getCurrentPage);
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionChecking, setSessionChecking] = useState(false);
  const [authError, setAuthError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [query, setQuery] = useState("");
  const [medications, setMedications] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [selectedMedication, setSelectedMedication] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    async function updatePageFromHash() {
      const page = getCurrentPage();
      setCurrentPage(page);
      setAuthError("");

      if (page !== "workspace") {
        setSessionChecking(false);
        return;
      }

      setSessionChecking(true);
      try {
        const response = await fetch("/api/v1/auth/session");
        const result = await response.json();

        if (response.status === 401) {
          setCurrentUser(null);
          window.location.hash = "#/login";
          return;
        }
        if (!response.ok) {
          throw new Error(result.error || "Could not check your account.");
        }

        setCurrentUser(result.user);
      } catch (error) {
        setAuthError(
          error instanceof TypeError
            ? "Could not reach OcuPharm. Check that the API server is running."
            : error.message,
        );
      } finally {
        setSessionChecking(false);
      }
    }

    updatePageFromHash();
    window.addEventListener("hashchange", updatePageFromHash);
    return () => window.removeEventListener("hashchange", updatePageFromHash);
  }, []);

  async function signOut() {
    setLogoutError("");
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not sign out.");
      }

      setCurrentUser(null);
      window.location.hash = "#/cover";
    } catch (error) {
      setLogoutError(
        error instanceof TypeError
          ? "Could not reach OcuPharm. Check that the API server is running."
          : error.message,
      );
    }
  }

  async function searchMedications(event) {
    event.preventDefault();

    const searchText = query.trim();
    if (!searchText) {
      setErrorMessage("Type a medication name to start your search.");
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setErrorMessage("");
    setMedications([]);
    setSelectedMedication(null);
    setHasSearched(true);

    try {
      const response = await fetch(
        `/api/v1/medications/search?q=${encodeURIComponent(searchText)}`,
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "The medication search failed.");
      }

      setMedications(result.medications);
      setTotalResults(result.totalResults);
    } catch (error) {
      if (error instanceof TypeError) {
        setErrorMessage(
          "Could not reach OcuPharm. Check that the API server is running.",
        );
      } else {
        setErrorMessage(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (currentPage === "cover") {
    return <CoverPage />;
  }

  if (currentPage === "login") {
    return (
      <LoginPage
        onAuthenticated={(user) => {
          setCurrentUser(user);
          window.location.hash = "#/workspace";
        }}
      />
    );
  }

  if (currentPage === "signup") {
    return <SignupPage />;
  }

  if (currentPage === "verify-email") {
    return <VerifyEmailPage />;
  }

  if (currentPage === "workspace" && authError) {
    return (
      <div className="auth-guard-page" role="alert">
        <p>We couldn’t verify your account.</p>
        <p>{authError}</p>
        <a href="#/login">Return to sign in</a>
      </div>
    );
  }

  if (currentPage === "workspace" && (sessionChecking || !currentUser)) {
    return (
      <div className="auth-guard-page" role="status">
        Checking your account…
      </div>
    );
  }

  return (
    <div className="app-shell" id="top">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="OcuPharm home">
          <span className="brand-mark" aria-hidden="true">
            O
          </span>
          <span className="brand-name">ocu<span>pharm</span></span>
        </a>

        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#top" aria-current="page">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
              <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
              <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
              <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
            </svg>
            Overview
          </a>
          <a className="nav-link" href="#search">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            Medication search
          </a>
          <a className="nav-link" href="#about">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3.5 20 7v5.1c0 4.2-3 7.1-8 8.4-5-1.3-8-4.2-8-8.4V7l8-3.5Z" />
              <path d="m8.8 12 2.1 2.1 4.5-4.5" />
            </svg>
            About the data
          </a>
        </nav>

        <div className="sidebar-spacer" />

        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 3.5 20 7v5.1c0 4.2-3 7.1-8 8.4-5-1.3-8-4.2-8-8.4V7l8-3.5Z" />
              <path d="m8.8 12 2.1 2.1 4.5-4.5" />
            </svg>
          </span>
          <p className="note-title">Evidence, with context</p>
          <p className="note-copy">
            Explore public reports. They are signals, not proof of cause.
          </p>
        </div>

        <div className="sidebar-footer">
          <span className="footer-avatar">O</span>
          <span>
            <strong>OcuPharm</strong>
            <small>Research workspace</small>
          </span>
          <span className="footer-status" aria-label="Workspace ready" />
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>Overview</strong>
          </div>
          <div className="topbar-note">
            <span className="status-dot" />
            {currentUser.role === "healthcare-professional"
              ? "Doctor / healthcare professional"
              : currentUser.role.charAt(0).toUpperCase() +
                currentUser.role.slice(1)}
          </div>
          <button
            className="workspace-logout"
            type="button"
            onClick={signOut}
          >
            Sign out
          </button>
        </header>

        <main className="page-content">
          {logoutError && (
            <div className="search-message error-message" role="alert">
              <span className="message-symbol">!</span>
              {logoutError}
            </div>
          )}
          <section className="welcome-panel" aria-labelledby="welcome-heading">
            <div className="welcome-copy">
              <p className="eyebrow">
                <span className="eyebrow-line" />
                MEDICATION SAFETY, MADE CLEARER
              </p>
              <h1 id="welcome-heading">
                A clearer view
                <br />
                of medication safety.
              </h1>
              <p className="welcome-description">
                Search a medicine to explore its FDA label and reported
                adverse events, all in one thoughtful workspace.
              </p>

              <form className="search-form" id="search" onSubmit={searchMedications}>
                <label className="search-label" htmlFor="medication-search">
                  Find a medication
                </label>
                <div className="search-control">
                  <svg
                    className="search-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle cx="10.8" cy="10.8" r="6.8" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                  <input
                    id="medication-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Try a name, like latanoprost"
                    autoComplete="off"
                  />
                  <button type="submit" disabled={loading}>
                    {loading ? "Searching..." : "Search"}
                    {!loading && (
                      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="M4 10h11M10 5l5 5-5 5" />
                      </svg>
                    )}
                  </button>
                </div>
                <p className="search-hint">
                  Search medication names from the RxNorm database.
                </p>
              </form>
            </div>

            <div className="welcome-art" aria-hidden="true">
              <div className="workspace-file">
                <div className="workspace-file-header">
                  <span>OCUPHARM / MEDICATION FILE</span>
                  <span>01</span>
                </div>
                <div className="workspace-file-title">
                  <span className="workspace-file-rx">Rx</span>
                  <span>
                    <small>STANDARDIZED CONCEPT</small>
                    <strong>Medication profile</strong>
                  </span>
                </div>
                <div className="workspace-file-row">
                  <span>01</span>
                  <strong>Product label</strong>
                  <small>openFDA</small>
                </div>
                <div className="workspace-file-row">
                  <span>02</span>
                  <strong>Safety reports</strong>
                  <small>openFDA</small>
                </div>
                <div className="workspace-file-row">
                  <span>03</span>
                  <strong>Saved analysis</strong>
                  <small>OcuPharm</small>
                </div>
                <p>Reported events are signals, not proof.</p>
              </div>
              <span className="workspace-file-stamp">SOURCE / TRACEABLE</span>
            </div>
          </section>

          {errorMessage && (
            <div className="search-message error-message" role="alert">
              <span className="message-symbol">!</span>
              {errorMessage}
            </div>
          )}

          {hasSearched && !errorMessage && !loading && (
            <section className="results-panel" aria-live="polite">
              <div className="results-heading">
                <div>
                  <p className="section-kicker">RXNORM RESULTS</p>
                  <h2>
                    {medications.length > 0
                      ? `Matches for “${query.trim()}”`
                      : "No matching medications"}
                  </h2>
                </div>
                {medications.length > 0 && (
                  <span className="result-count">
                    {totalResults} {totalResults === 1 ? "match" : "matches"}
                  </span>
                )}
              </div>

              {medications.length > 0 ? (
                <div
                  className={`results-layout ${
                    selectedMedication ? "has-selection" : ""
                  }`}
                >
                  <div className="medication-list">
                    {medications.map((medication) => (
                      <button
                        className={`medication-result ${
                          selectedMedication?.rxcui === medication.rxcui
                            ? "selected"
                            : ""
                        }`}
                        key={medication.rxcui}
                        type="button"
                        onClick={() => setSelectedMedication(medication)}
                        aria-pressed={
                          selectedMedication?.rxcui === medication.rxcui
                        }
                      >
                        <span className="medicine-symbol" aria-hidden="true">
                          Rx
                        </span>
                        <span className="medication-result-copy">
                          <strong>{medication.name}</strong>
                          <small>
                            {medication.tty} <span>·</span> RxCUI{" "}
                            {medication.rxcui}
                          </small>
                        </span>
                        <svg
                          className="result-chevron"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path d="m7 4 6 6-6 6" />
                        </svg>
                      </button>
                    ))}
                  </div>

                  {selectedMedication && (
                    <MedicationDetails
                      key={selectedMedication.rxcui}
                      medication={selectedMedication}
                    />
                  )}
                </div>
              ) : (
                <p className="empty-results">
                  Try another spelling or search by a different medication name.
                </p>
              )}
            </section>
          )}

          <section className="feature-section" id="about">
            <div className="section-heading">
              <div>
                <p className="section-kicker">YOUR RESEARCH WORKSPACE</p>
                <h2>Everything starts with a medicine.</h2>
              </div>
              <p className="section-caption">
                A simple path from a search to useful context.
              </p>
            </div>

            <div className="feature-grid">
              <article className="feature-card">
                <span className="feature-number">01</span>
                <span className="feature-icon icon-search" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="10.8" cy="10.8" r="6.8" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                </span>
                <h3>Find the right medicine</h3>
                <p>
                  Search medication names and strengths using standardized
                  RxNorm concepts.
                </p>
              </article>
              <article className="feature-card">
                <span className="feature-number">02</span>
                <span className="feature-icon icon-label" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M6 3.5h8l4 4v13H6z" />
                    <path d="M14 3.5v4h4M9 12h6M9 16h6" />
                  </svg>
                </span>
                <h3>Explore FDA information</h3>
                <p>
                  Review available product-label sections and reported
                  reactions together.
                </p>
              </article>
              <article className="feature-card">
                <span className="feature-number">03</span>
                <span className="feature-icon icon-insight" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4 19.5h16M6.5 16V10m5.5 6V5m5.5 11v-3" />
                    <circle cx="6.5" cy="8" r="1" />
                    <circle cx="12" cy="3.5" r="1" />
                    <circle cx="17.5" cy="11" r="1" />
                  </svg>
                </span>
                <h3>Understand the context</h3>
                <p>
                  See what has been saved, with clear reminders about what
                  safety reports can and cannot tell us.
                </p>
              </article>
            </div>
          </section>

          <footer className="page-footer">
            <span>OcuPharm <span className="footer-separator">·</span> Built for learning and research</span>
            <span>Public reports are not proof of cause or medical advice.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
