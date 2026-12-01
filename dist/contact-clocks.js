const contactClocks = Array.from(document.querySelectorAll("[data-timezone]"), (clock) => ({
  clock,
  time: clock.querySelector("time"),
  format: new Intl.DateTimeFormat("en-US", {
    timeZone: clock.dataset.timezone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short"
  })
}));

const yearTitle = document.querySelector("#year-progress-title");
const yearCard = yearTitle.parentElement;
const yearBar = yearCard.querySelector("progress");
const yearPercent = yearCard.querySelector(".year-percent");
const yearElapsed = yearCard.querySelector(".year-elapsed");
const bengaluruYear = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric" });

function updateContactClocks() {
  const now = new Date();
  for (const { clock, time, format } of contactClocks) {
    const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
    const hour = Number(parts.hour);
    const minute = Number(parts.minute);
    const second = Number(parts.second);
    time.textContent = `${parts.hour}:${parts.minute}:${parts.second} ${clock.dataset.zoneLabel || parts.timeZoneName}`;
    time.dateTime = now.toISOString();
    clock.style.setProperty("--hours", `${hour % 12 * 30 + minute / 2}deg`);
    clock.style.setProperty("--minutes", `${minute * 6 + second / 10}deg`);
    clock.style.setProperty("--seconds", `${second * 6}deg`);
  }
  const year = Number(bengaluruYear.format(now));
  const start = Date.parse(`${year}-01-01T00:00:00+05:30`);
  const end = Date.parse(`${year + 1}-01-01T00:00:00+05:30`);
  const elapsed = now - start;
  const percent = elapsed / (end - start) * 100;
  const days = Math.floor(elapsed / 86400000);
  const clock = new Date(elapsed % 86400000).toISOString().slice(11, 19);
  yearTitle.textContent = `${year} progress`;
  yearBar.value = percent;
  yearPercent.textContent = `${(Math.floor(percent * 100) / 100).toFixed(2)}%`;
  yearElapsed.textContent = `${days} ${days === 1 ? "day" : "days"} · ${clock}`;
  setTimeout(updateContactClocks, 1000 - now.getTime() % 1000);
}

updateContactClocks();
