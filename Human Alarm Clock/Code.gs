// Shared storage for Human Alarm Clock. Paste into a project at script.google.com.
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function doGet() {
  return reply(readAll());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // one change at a time
  try {
    const req = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    if (req.action === "set" && DATE.test(req.date)) {
      const x = req.entry || {};
      props.setProperty("d:" + req.date, JSON.stringify({
        serviceLevel: String(x.serviceLevel || "").slice(0, 10),
        note: String(x.note || "").slice(0, 500),
        paid: x.paid === true
      }));
    } else if (req.action === "remove" && DATE.test(req.date)) {
      props.deleteProperty("d:" + req.date);
    } else if (req.action === "rest" && DATE.test(req.date) && Array.isArray(req.days)) {
      const history = JSON.parse(props.getProperty("rest") || "[]")
        .filter(function (item) { return item.startDate < req.date; });
      history.push({ startDate: req.date, days: req.days.slice(0, 2).map(Number) });
      props.setProperty("rest", JSON.stringify(history));
    } else {
      return reply({ error: "Invalid request" });
    }
    return reply(readAll());
  } finally {
    lock.releaseLock();
  }
}

function readAll() {
  const all = PropertiesService.getScriptProperties().getProperties();
  const schedule = {};
  Object.keys(all).forEach(function (key) {
    if (key.indexOf("d:") === 0) schedule[key.slice(2)] = JSON.parse(all[key]);
  });
  return { schedule: schedule, restHistory: JSON.parse(all.rest || "[]") };
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
