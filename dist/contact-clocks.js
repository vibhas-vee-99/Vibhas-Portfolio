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
  setTimeout(updateContactClocks, 1000 - now.getTime() % 1000);
}

updateContactClocks();
