// Nota 2.0 — Scriptable
const url = "https://api.github.com/repos/reznykvalerii-web/nota-widget/contents/widget.json?ref=main";
const fm = FileManager.local();
const cache = fm.joinPath(fm.documentsDirectory(), "nota-widget-cache-v2.json");
let saved = null;
try {
  if (fm.fileExists(cache)) saved = JSON.parse(fm.readString(cache));
} catch (_) {}
let fresh = false;
try {
  const req = new Request(url + "&t=" + Date.now());
  req.timeoutInterval = 10;
  req.headers = {
    "Accept": "application/vnd.github.raw+json",
    "Cache-Control": "no-cache, no-store, max-age=0",
    "Pragma": "no-cache"
  };
  const data = await req.loadJSON();
  if (req.response.statusCode !== 200 || !Array.isArray(data.rows) ||
      !data.rows.every(r => Array.isArray(r) && r.length >= 2)) {
    throw new Error("Invalid response");
  }
  saved = {data, loadedAt: Date.now()};
  fresh = true;
  try { fm.writeString(cache, JSON.stringify(saved)); } catch (_) {}
} catch (_) {}

const d = saved ? saved.data : {title:"НОТА", rows:[["Связь","Нет данных"]]};
const s = d.settings || {};
function color(v, fallback) {
  return new Color(typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
}
const w = new ListWidget();
const accent = color(s.accent, "#6EE7B7");
w.backgroundColor = color(s.background, "#101827");
w.setPadding(10, 11, 10, 11);
function txt(parent, value, size, c, bold = false) {
  const t = parent.addText(String(value));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = c;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  return t;
}
const head = w.addStack();
head.centerAlignContent();
txt(head, "● " + (d.title || "НОТА"), 17, accent, true);
head.addSpacer();
if (typeof head.addRefreshButton === "function") {
  head.addRefreshButton("↻");
} else {
  txt(head, "↻", 16, accent, true);
  w.url = URLScheme.forRunningScript();
}
w.addSpacer(5);
const limit = config.widgetFamily === "large" ? 12 : 4;
for (const item of d.rows.slice(0, limit)) {
  const row = w.addStack();
  row.centerAlignContent();
  txt(row, item[0], 11, Color.white());
  row.addSpacer(4);
  row.addSpacer();
  txt(row, item[1], 11, accent, true);
  w.addSpacer(3);
}
w.addSpacer();
const df = new DateFormatter();
df.dateFormat = "HH:mm:ss";
const stamp = saved ? df.string(new Date(saved.loadedAt)) : "—";
txt(w, (fresh ? "Загрузка " : "Кеш ") + stamp, 9,
    new Color(fresh ? "#94A3B8" : "#FBBF24"));
const seconds = Math.min(3600, Math.max(60, Number(s.refreshSeconds) || 60));
w.refreshAfterDate = new Date(Date.now() + seconds * 1000);
Script.setWidget(w);
if (!config.runsInWidget) await w.presentSmall();
Script.complete();
