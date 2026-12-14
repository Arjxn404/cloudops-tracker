import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="state-box">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/" className="button button-primary">
        Go to dashboard
      </Link>
    </section>
  );
}
