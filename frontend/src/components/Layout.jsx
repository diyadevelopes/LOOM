import { Link, NavLink, Outlet } from "react-router-dom";
import { useAnalysis } from "../context/AnalysisContext";
import { useAuth } from "../context/AuthContext";

function Layout() {
  const { edaSummary } = useAnalysis();
  const { user, ready, logout, isAuthenticated } = useAuth();

  return (
    <div className="app app--with-nav">
      <nav className="site-nav" aria-label="Main">
        <NavLink to="/" className="site-nav__brand">
          TADAA
        </NavLink>
        <div className="site-nav__links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `site-nav__link${isActive ? " active" : ""}`}
          >
            Home
          </NavLink>
          <NavLink
            to="/analyze"
            className={({ isActive }) => `site-nav__link${isActive ? " active" : ""}`}
          >
            Analyze
          </NavLink>
          <NavLink
            to="/results"
            className={({ isActive }) =>
              `site-nav__link${isActive ? " active" : ""}${
                !edaSummary ? " site-nav__link--muted" : ""
              }`
            }
            aria-disabled={!edaSummary}
            onClick={(e) => {
              if (!edaSummary) e.preventDefault();
            }}
          >
            Results
          </NavLink>
          <NavLink
            to="/visualize"
            className={({ isActive }) => `site-nav__link${isActive ? " active" : ""}`}
          >
            Visualize
          </NavLink>
          <NavLink
            to="/activity"
            className={({ isActive }) => `site-nav__link${isActive ? " active" : ""}`}
          >
            Activity
          </NavLink>
        </div>
        <div className="site-nav__auth">
          {!ready ? (
            <span className="site-nav__user site-nav__user--muted">…</span>
          ) : isAuthenticated ? (
            <>
              <span className="site-nav__user" title={user.email || user.username}>
                {user.email || user.username}
              </span>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => logout()}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="site-nav__link site-nav__link--cta">
                Sign in
              </Link>
              <Link to="/register" className="btn btn--primary btn--small">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
      <Outlet />
    </div>
  );
}

export default Layout;
