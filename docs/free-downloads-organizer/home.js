// Keep the static preview visible when the existing homepage bundle replaces its fallback.
const preview = document.querySelector('[aria-label="Free Downloads Organizer"]')?.cloneNode(true);
const root = document.getElementById("root");
function attachPreview() {
  const features = root.querySelector("#features");
  const links = root.querySelectorAll('a[href="/tools/"]');
  if (!features) return;
  observer.disconnect();
  features.before(preview);
  for (const link of links) link.href = "/free-downloads-organizer/";
}
const observer = new MutationObserver(attachPreview);
if (preview && root && location.pathname === "/") {
  observer.observe(root, { childList: true, subtree: true });
  attachPreview();
}
