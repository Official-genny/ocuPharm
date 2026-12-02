import { useEffect, useState } from "react";
import "./PortalPages.css";

function BrandLink() {
  return (
    <a className="portal-brand" href="#/cover" aria-label="OcuPharm home">
      <span className="portal-brand-mark" aria-hidden="true">
        O
      </span>
      <span>
        OcuPharm
        <small>Medication safety research</small>
      </span>
    </a>
  );
}

export function CoverPage() {
  return (
    <div className="portal-page cover-page">
      <header className="portal-header">
        <BrandLink />
        <nav className="portal-navigation" aria-label="Main navigation">
          <a href="#approach">Our approach</a>
          <a href="#/login">Sign in</a>
          <a className="portal-nav-action" href="#/workspace">
            Open workspace
          </a>
        </nav>
      </header>

      <main>
        <section className="cover-hero" aria-labelledby="cover-title">
          <div className="cover-copy">
            <p className="portal-eyebrow">
              MEDICATION RESEARCH, GROUNDED IN PUBLIC SOURCES
            </p>
            <h1 id="cover-title">Read the label. Follow the reports.</h1>
            <p className="cover-description">
              Search medicines, open FDA product labels and review submitted
              adverse-event reports together. Each source stays traceable, and
              the limits of the data stay clear.
            </p>
            <div className="cover-actions">
              <a className="portal-primary-action" href="#/workspace">
                Search medicines
                <span aria-hidden="true">→</span>
              </a>
              <a className="portal-text-action" href="#effects">
                Explore example effects
              </a>
            </div>
            <p className="cover-audience">
                For students, researchers, healthcare professionals, and patients.
            </p>
          </div>

          <div
            className="cover-preview-stage"
            role="group"
            aria-label="Preview of the OcuPharm medication research workspace"
          >
            <div className="preview-stage-topline">
              <span>OCUPHARM / RESEARCH WORKSPACE</span>
              <span>PUBLIC DATA</span>
            </div>
            <div className="preview-app-window">
              <div className="preview-app-header">
                <span className="preview-app-mark" aria-hidden="true">
                  O
                </span>
                <span className="preview-app-title">
                  Medication record
                  <small>Evidence workspace</small>
                </span>
                <span className="preview-app-badge">PREVIEW</span>
              </div>

              <div className="preview-app-content">
                <span className="preview-field-label">FIND A MEDICINE</span>
                <div className="preview-search-field">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="8.5" cy="8.5" r="5.5" />
                    <path d="m12.5 12.5 4 4" />
                  </svg>
                  <span>Search by name or RxCUI</span>
                  <kbd>↵</kbd>
                </div>

                <div className="preview-record-heading">
                  <span>MEDICATION INFORMATION</span>
                  <span>RxNorm</span>
                </div>
                <div className="preview-tabs" aria-hidden="true">
                  <span>FDA label</span>
                  <span className="selected">Reports</span>
                  <span>Analytics</span>
                </div>

                <div className="preview-report">
                  <span className="preview-report-number">01</span>
                  <div>
                    <span className="preview-field-label">OPENFDA</span>
                    <strong>Read each report in context.</strong>
                    <p>
                      Review submitted events alongside product information.
                    </p>
                  </div>
                  <span className="preview-report-arrow" aria-hidden="true">
                    ↗
                  </span>
                </div>
                <div className="preview-caveat">
                  <span aria-hidden="true">i</span>
                  <p>
                    A reported event does not prove the medicine caused it.
                  </p>
                </div>
              </div>
            </div>
            <div className="preview-stage-footer">
              <span>01 / MEDICATION</span>
              <span>02 / SOURCE</span>
              <span>03 / CONTEXT</span>
            </div>
          </div>
        </section>

        <section
          className="effects-section"
          id="effects"
          aria-labelledby="effects-title"
        >
          <div className="effects-heading">
            <div>
              <p className="portal-eyebrow">EXAMPLES FROM SAFETY REPORTS</p>
              <h2 id="effects-title">
                Some reported effects are easier to picture.
              </h2>
            </div>
            <p>
              Real clinical photographs show two specific examples. The stool
              photo is related to cholera, not typical of most diarrhea.
            </p>
          </div>

          <div className="effect-card-grid">
            <article className="effect-card">
              <figure className="effect-photo">
                <div className="effect-photo-frame">
                  <img
                    src="/images/effects/anterior-uveitis.jpg"
                    alt="Clinical photograph of anterior uveitis showing a red, inflamed eye"
                    width="360"
                    height="238"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <figcaption>
                  Photo:{" "}
                  <a
                    href="https://commons.wikimedia.org/wiki/File:Anterior-uveitis.jpg"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Jonathan Trobe, M.D.
                  </a>
                  {" · "}
                  <a
                    href="https://creativecommons.org/licenses/by/3.0/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    CC BY 3.0
                  </a>
                  {" · Cropped to fit"}
                </figcaption>
              </figure>
              <div className="effect-card-copy">
                <p className="effect-category">EYE / INFLAMMATION</p>
                <h3>Anterior uveitis</h3>
                <p>
                  A real clinical example. Appearance varies, and a photograph
                  cannot identify the cause.
                </p>
              </div>
            </article>

            <article className="effect-card">
              <figure className="effect-photo">
                <div className="effect-photo-frame">
                  <img
                    src="/images/effects/cholera-stool.jpg"
                    alt="Photograph of a sample of watery stool associated with cholera"
                    width="960"
                    height="720"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <figcaption>
                  Photo:{" "}
                  <a
                    href="https://commons.wikimedia.org/wiki/File:Cholera_patient_stool.jpg"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ajay Kumar Chaurasiya
                  </a>
                  {" · "}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    CC BY-SA 4.0
                  </a>
                  {" · Resized and cropped for display"}
                </figcaption>
              </figure>
              <div className="effect-card-copy">
                <p className="effect-category">DIGESTIVE / STOOL SAMPLE</p>
                <h3>Rice-water stool</h3>
                <p>
                  This appearance is associated with cholera and is not typical
                  of most diarrhea.
                </p>
              </div>
            </article>
          </div>

          <p className="effects-disclaimer">
            Clinical photographs are examples, not diagnostic references.
            Safety reports do not prove that a medicine caused an event.
          </p>
        </section>

        <section className="approach-section" id="approach">
          <div className="approach-heading">
            <p className="portal-eyebrow">A THOUGHTFUL PLACE TO START</p>
            <h2>Three views. One medicine.</h2>
          </div>
          <ol className="approach-list">
            <li>
              <span>01</span>
              <h3>Find the right medicine</h3>
              <p>Search standardized medication concepts from RxNorm.</p>
            </li>
            <li>
              <span>02</span>
              <h3>Read the official label</h3>
              <p>Review available product information from openFDA.</p>
            </li>
            <li>
              <span>03</span>
              <h3>Explore reported events</h3>
              <p>
                See reports in context. A report is not proof that a medicine
                caused an effect.
              </p>
            </li>
          </ol>
        </section>

        <section className="source-note" aria-labelledby="source-note-title">
          <p className="portal-eyebrow">BUILT AROUND PUBLIC SOURCES</p>
          <h2 id="source-note-title">
            Useful for research. Not a substitute for clinical judgment.
          </h2>
          <p>
            OcuPharm presents information from RxNorm and FDA public datasets.
            Adverse-event reports can be incomplete and cannot establish
            causation.
          </p>
          <a href="#/workspace">
            Go to medication search <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>

      <footer className="portal-footer">
        <BrandLink />
        <span>Public information, presented with care.</span>
      </footer>
    </div>
  );
}

async function submitAuthRequest(path, values) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(values),
  });
  const result = await response.json();

  if (!response.ok) {
    const error = new Error(result.error || "The request could not be completed.");
    error.code = result.code;
    throw error;
  }

  return result;
}

function getRequestErrorMessage(error) {
  if (error instanceof TypeError) {
    return "Could not reach OcuPharm. Check that the API server is running.";
  }

  return error.message;
}

function AuthLayout({ children, pageLabel }) {
  return (
    <div className="portal-page login-page">
      <header className="portal-header">
        <BrandLink />
        <a className="login-back-link" href="#/cover">
          Back to OcuPharm
        </a>
      </header>

      <main className="login-layout">
        <section className="login-introduction">
          <p className="portal-eyebrow">A WORKSPACE FOR CAREFUL INQUIRY</p>
          <h1>Good research begins with good questions.</h1>
          <p>
            OcuPharm brings public medication information together for people
            studying how medicines are used and reported.
          </p>
          <ul aria-label="OcuPharm account roles">
            <li>Students</li>
            <li>Researchers</li>
            <li>Doctors and healthcare professionals</li>
            <li>Patients</li>
          </ul>
        </section>

        <section className="login-card" aria-label={pageLabel}>
          {children}
        </section>
      </main>

      <footer className="portal-footer">
        <BrandLink />
        <span>Public information, presented with care.</span>
      </footer>
    </div>
  );
}

export function LoginPage({ onAuthenticated }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    setMessage("");
    setNeedsVerification(false);

    try {
      const result = await submitAuthRequest("/api/v1/auth/login", {
        email,
        password,
      });
      onAuthenticated(result.user);
    } catch (error) {
      setErrorMessage(getRequestErrorMessage(error));
      setNeedsVerification(error.code === "email_not_verified");
      if (error.code === "email_not_verified") {
        sessionStorage.setItem("ocupharm.pendingEmail", email.trim());
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout pageLabel="Sign in">
      <p className="portal-eyebrow">YOUR OCUPHARM ACCOUNT</p>
      <h2 id="login-title">Sign in</h2>
      <p className="auth-page-description">
        Sign in with the email address you verified.
      </p>

      <form className="login-form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email address</label>
        <input
          id="login-email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={254}
          required
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          name="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          maxLength={128}
          required
        />

        <button type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
        {errorMessage && (
          <p className="login-feedback auth-error" role="alert">
            {errorMessage}
          </p>
        )}
        {message && (
          <p className="login-feedback" role="status">
            {message}
          </p>
        )}
        {needsVerification && (
          <a className="auth-inline-link" href="#/verify-email">
            Resend the verification email
          </a>
        )}
      </form>

      <p className="login-registration-note">
        New to OcuPharm? <a href="#/signup">Create an account</a>
      </p>
      <p className="auth-role-note">
        Your selected role is for future dashboard personalization. Healthcare
        professional status is self-reported, not verified.
      </p>
    </AuthLayout>
  );
}

export function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("student");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await submitAuthRequest("/api/v1/auth/signup", { email, password, role });
      sessionStorage.setItem("ocupharm.pendingEmail", email.trim());
      window.location.hash = "#/verify-email";
    } catch (error) {
      setErrorMessage(getRequestErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout pageLabel="Create an account">
      <p className="portal-eyebrow">JOIN OCUPHARM</p>
      <h2 id="signup-title">Create your account</h2>
      <p className="auth-page-description">
        Choose a role. Everyone starts with the same research workspace.
      </p>

      <form className="login-form" onSubmit={handleSubmit}>
        <label htmlFor="signup-email">Email address</label>
        <input
          id="signup-email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={254}
          required
        />

        <label htmlFor="signup-role">I am using OcuPharm as a</label>
        <select
          id="signup-role"
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          required
        >
          <option value="student">Student</option>
          <option value="researcher">Researcher</option>
          <option value="healthcare-professional">
            Doctor / healthcare professional
          </option>
          <option value="patient">Patient</option>
        </select>
        <p className="auth-role-note">
          Roles are self-selected and do not verify professional credentials.
        </p>

        <label htmlFor="signup-password">Password</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          aria-describedby="signup-password-hint"
          required
        />
        <p className="auth-role-note" id="signup-password-hint">
          Use at least 12 characters.
        </p>

        <label htmlFor="signup-confirm-password">Confirm password</label>
        <input
          id="signup-confirm-password"
          name="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          maxLength={128}
          required
        />

        <button type="submit" disabled={submitting}>
          {submitting ? "Creating account..." : "Create account"}
        </button>
        {errorMessage && (
          <p className="login-feedback auth-error" role="alert">
            {errorMessage}
          </p>
        )}
      </form>

      <p className="login-registration-note">
        Already have an account? <a href="#/login">Sign in</a>
      </p>
      <p className="auth-role-note">
        We only need your email, password, and selected role for this MVP. Do
        not enter medical or health details here.
      </p>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const [email, setEmail] = useState(
    () => sessionStorage.getItem("ocupharm.pendingEmail") || "",
  );
  const [status, setStatus] = useState(
    () => (window.location.hash.includes("token=") ? "verifying" : "ready"),
  );
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const query = window.location.hash.split("?")[1] || "";
    const token = new URLSearchParams(query).get("token");
    if (!token) {
      return undefined;
    }

    let active = true;
    submitAuthRequest("/api/v1/auth/verification/confirm", { token })
      .then((result) => {
        if (active) {
          setStatus("verified");
          setMessage(result.message);
          sessionStorage.removeItem("ocupharm.pendingEmail");
        }
      })
      .catch((error) => {
        if (active) {
          setStatus("error");
          setErrorMessage(getRequestErrorMessage(error));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleResend(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    setMessage("");

    try {
      const result = await submitAuthRequest(
        "/api/v1/auth/verification/resend",
        { email },
      );
      setMessage(result.message);
    } catch (error) {
      setErrorMessage(getRequestErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout pageLabel="Verify your email">
      <p className="portal-eyebrow">EMAIL VERIFICATION</p>
      <h2 id="verification-title">
        {status === "verifying"
          ? "Checking your link"
          : status === "verified"
            ? "Email verified"
            : "Check your inbox"}
      </h2>
      {status === "verifying" ? (
        <p className="auth-page-description" role="status">
          We’re checking your one-time verification link.
        </p>
      ) : status === "verified" ? (
        <>
          <p className="auth-page-description" role="status">
            {message}
          </p>
          <a className="portal-primary-action auth-action-link" href="#/login">
            Continue to sign in <span aria-hidden="true">→</span>
          </a>
        </>
      ) : (
        <>
          <p className="auth-page-description">
            We sent a verification link to{" "}
            <strong>{email || "your email address"}</strong>. The link expires
            after 24 hours. Verify your email before signing in.
          </p>
          {status === "error" && (
            <p className="login-feedback auth-error" role="alert">
              {errorMessage}
            </p>
          )}

          <form className="login-form auth-resend-form" onSubmit={handleResend}>
            <label htmlFor="verification-email">Email address</label>
            <input
              id="verification-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              required
            />
            <button type="submit" disabled={submitting}>
              {submitting ? "Sending..." : "Send a new verification link"}
            </button>
            {message && (
              <p className="login-feedback" role="status">
                {message}
              </p>
            )}
            {errorMessage && status !== "error" && (
              <p className="login-feedback auth-error" role="alert">
                {errorMessage}
              </p>
            )}
          </form>
          <p className="login-registration-note">
            Already verified? <a href="#/login">Sign in</a>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
