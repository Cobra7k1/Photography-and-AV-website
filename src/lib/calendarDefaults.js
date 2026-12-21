// All visitors see the same business date regardless of their own time zone.
const utahClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver', year: 'numeric', month: 'numeric', day: 'numeric'
});

export function businessDate(now = new Date()) {
  const parts = Object.fromEntries(utahClock.formatToParts(now).map(p => [p.type, p.value]));
  return new Date(+parts.year, +parts.month - 1, +parts.day);
}

// Limited session hours, independent of bookings. Months are zero-based.
export function defaultAvailability(year, month, day, today = businessDate()) {
  const first = new Date(year, month, 1).getDay();
  if ((first + day - 1) % 7 === 0) return 'unavailable';

  const offset = (year - today.getFullYear()) * 12 + month - today.getMonth();
  if (offset < 0 || offset > 2) return 'available';

  const days = new Date(year, month + 1, 0).getDate();
  const limit = [Math.round(days * 0.40), Math.round(days * 0.10), 1][offset];
  const eligible = [];
  for (let d = 1; d <= days; d++) {
    if ((first + d - 1) % 7 !== 0) eligible.push(d);
  }

  // A stride of 11 visits every eligible day (24–27) without repeats.
  // Keep earlier choices when the same month moves closer.
  const start = (year * 12 + month) * 7;
  for (let i = 0; i < limit; i++) {
    if (eligible[(start + 11 * i) % eligible.length] === day) return 'partial';
  }
  return 'available';
}
