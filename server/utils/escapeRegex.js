// Escapes characters that have special meaning in a regular expression,
// so user search text like "api (prod)" is matched literally and can't break the query.
export default function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
