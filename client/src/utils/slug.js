// "In Progress" -> "in-progress", used to build CSS class names.
export default function slug(text) {
  return String(text).toLowerCase().replace(/\s+/g, '-');
}
