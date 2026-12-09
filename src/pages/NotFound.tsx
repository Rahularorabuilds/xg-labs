import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="state">
      <h1>Page not found</h1>
      <p className="muted">That club, match or page doesn't exist.</p>
      <Link to="/" className="link">Back to the overview →</Link>
    </div>
  );
}
