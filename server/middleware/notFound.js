// Runs when no route matched the request.
export default function notFound(req, res) {
  res.status(404).json({ success: false, error: { message: 'Route not found' } });
}
