const byId = id => document.getElementById(id);
const sample = [
  "Downloads/invoice-april.pdf", "Downloads/IMG_1820.jpg", "Downloads/invoice-may.xlsx",
  "Downloads/Workshop notes.docx", "Downloads/Setup.msi", "Downloads/Meeting.mp3"
].map((path, index) => ({ path, size: [92022, 4250010, 84030, 56000, 129000000, 17400000][index], modified: new Date(2025, index, 12) }));

const categories = new Map();
for (const [category, extensions] of Object.entries({
  Images: "jpg jpeg png webp gif svg heic heif avif bmp tif tiff raw dng",
  Documents: "pdf doc docx txt md rtf odt pages epub",
  Spreadsheets: "xls xlsx csv tsv numbers ods",
  Presentations: "ppt pptx key odp",
  Video: "mp4 mov webm mkv avi m4v",
  Audio: "mp3 flac m4a aac wav ogg",
  Archives: "zip tar gz 7z rar bz2",
  Installers: "exe msi dmg pkg deb apk",
  Code: "js ts tsx jsx json py html css java cpp rb sql"
})) {
  for (const extension of extensions.split(" ")) categories.set(extension, category);
}

function metadata(file, path = file.webkitRelativePath || file.name) {
  return { path, size: file.size, modified: new Date(file.lastModified) };
}

// Directory readers can return multiple batches even for a single folder.
async function collect(entry, prefix, result) {
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
    result.push(metadata(file, prefix + file.name));
    return;
  }
  const reader = entry.createReader();
  while (true) {
    const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
    if (!batch.length) return;
    for (const child of batch) await collect(child, prefix + entry.name + "/", result);
  }
}

function formatSize(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let index = 0;
  while (bytes >= 1000 && index < units.length - 1) {
    bytes /= 1000;
    index++;
  }
  return Number(bytes.toFixed(2)) + " " + units[index];
}

function groupName(rule, extension, modified, size) {
  if (rule === "size") {
    if (size < 1000000) return "Under 1 MB";
    return size < 100000000 ? "1 to under 100 MB" : "100 MB and up";
  }
  if (rule === "type") return categories.get(extension) || "Other";
  if (rule === "extension") return /^[a-z0-9_-]{1,24}$/.test(extension) ? extension.toUpperCase() : "Other";
  if (!Number.isFinite(modified.getTime())) return "Unknown date";
  const year = String(modified.getFullYear());
  return rule === "year" ? year : year + "/" + String(modified.getMonth() + 1).padStart(2, "0");
}

let selection = sample;
let plan = [];
let revision = 0;
const group = byId("group");
const sub = byId("sub");
const keyword = byId("keyword");
const target = byId("target");
const feedback = byId("status");

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render() {
  for (const option of sub.options) option.disabled = option.value === group.value;
  if (group.value === sub.value) sub.value = "none";
  const match = keyword.value.trim().toLowerCase();
  const folder = target.value.trim();
  const invalid = Boolean(match) && (!folder || /\.$|[<>:"/\\|?*\x00-\x1f]/.test(folder)
    || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(folder));
  target.setAttribute("aria-invalid", String(Boolean(invalid)));
  feedback.textContent = invalid ? "Enter a valid single folder name for the keyword rule." : "";
  byId("source").textContent = selection === sample ? "Sample files" : "Your selection";
  byId("export").disabled = !selection.length || Boolean(invalid);
  byId("clear").disabled = !selection.length;
  const folders = new Map();
  const counts = new Map();
  const before = document.createDocumentFragment();
  plan = [];
  const breakdown = new Map();
  let total = 0;
  for (const { path, modified, size } of selection) {
    const name = path.split("/").pop();
    const dot = name.lastIndexOf(".");
    const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
    total += size;
    const category = categories.get(extension) || "Other";
    const label = groupName(byId("breakdown").value, extension, modified, size);
    const stats = breakdown.get(label) || { count: 0, bytes: 0 };
    stats.count++;
    stats.bytes += size;
    breakdown.set(label, stats);
    let destination = groupName(group.value, extension, modified, size);
    if (match && !invalid && name.toLowerCase().includes(match)) destination = folder;
    if (sub.value !== "none") destination += "/" + groupName(sub.value, extension, modified, size);
    const proposed = destination + "/" + name;
    const key = proposed.normalize().toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
    const row = { original: path, proposed, category, bytes: size, modified, duplicate: false };
    plan.push(row);
    if (!folders.has(destination)) folders.set(destination, []);
    folders.get(destination).push({ name, row, key });
    const item = element("li", path);
    item.append(element("small", [category, formatSize(size), Number.isFinite(+modified) ? modified.toLocaleDateString() : "Unknown date"].join(" · ")));
    before.append(item);
  }

  const totals = [...breakdown].sort((a, b) => b[1].bytes - a[1].bytes);
  byId("totals").replaceChildren(...totals.map(([label, stats]) =>
    element("li", label + " · " + stats.count + " · " + formatSize(stats.bytes))));
  const after = document.createDocumentFragment();
  let duplicates = 0;
  for (const [path, entries] of [...folders].sort(([a], [b]) => a.localeCompare(b))) {
    const tree = document.createElement("details");
    tree.open = folders.size <= 8;
    tree.append(element("summary", path + "/  ·  " + entries.length));
    const list = document.createElement("ul");
    for (const { name, row, key } of entries) {
      row.duplicate = counts.get(key) > 1;
      if (row.duplicate) duplicates++;
      list.append(element("li", row.duplicate ? name + " — duplicate path" : name));
    }
    tree.append(list);
    after.append(tree);
  }
  byId("before").replaceChildren(before);
  byId("after").replaceChildren(after);
  const summary = plan.length + (plan.length === 1 ? " file" : " files")
    + " \u00b7 " + folders.size + (folders.size === 1 ? " destination folder" : " destination folders");
  byId("summary").textContent = plan.length
    ? summary + " · " + formatSize(total) + (duplicates ? " · " + duplicates + " files share destinations" : "")
    : "Choose files or try the sample to see a preview.";
}

function replaceSelection(files) {
  revision++;
  selection = files;
  render();
}

for (const control of [group, sub, keyword, target, byId("breakdown")]) control.oninput = render;
byId("clear").onclick = () => replaceSelection([]);
byId("sample").onclick = () => replaceSelection(sample);
byId("choose").onclick = () => byId("files").click();
byId("directory").onclick = () => byId("folder").click();
byId("directory").hidden = !("webkitdirectory" in byId("folder"));
for (const input of [byId("files"), byId("folder")]) {
  input.onchange = () => {
    if (input.files.length) replaceSelection(Array.from(input.files, file => metadata(file)));
    input.value = "";
  };
}

const drop = byId("drop");
window.addEventListener("dragover", event => event.preventDefault());
window.addEventListener("drop", event => event.preventDefault());
drop.ondragover = event => {
  event.preventDefault();
  drop.classList.add("active");
};
drop.ondragleave = () => drop.classList.remove("active");
drop.ondrop = async event => {
  event.preventDefault();
  drop.classList.remove("active");
  const request = ++revision;
  feedback.textContent = "Gathering file names…";
  try {
    const result = [];
    const items = [...event.dataTransfer.items].filter(item => item.kind === "file");
    // Capture all entries while the drag data store is still accessible.
    if (items.length && items[0].webkitGetAsEntry) {
      const entries = items.map(item => item.webkitGetAsEntry());
      for (const entry of entries) await collect(entry, "", result);
    } else {
      for (const file of event.dataTransfer.files) result.push(metadata(file));
    }
    if (request !== revision) return;
    if (result.length) replaceSelection(result);
    else feedback.textContent = "No files found. Choose files or a folder above.";
  } catch {
    if (request === revision) feedback.textContent = "Couldn’t list the entire selection. Try the file or folder picker.";
  }
};

byId("export").onclick = () => {
  const link = document.createElement("a");
  const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
  link.href = URL.createObjectURL(blob);
  link.download = "cleanora-plan.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
render();
