// Sends the standard success shape used by every endpoint:
// { success: true, data, message? }
export function sendSuccess(res, status, data, message) {
  const body = { success: true, data };
  if (message) body.message = message;
  return res.status(status).json(body);
}
