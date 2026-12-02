// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Ashraf Miah, Curio Data Pro Ltd

/** Convert the two obsolete HTTP-date formats to IMF-fixdate for validation. */
function canonicalDate(value: string, now: number): string {
  const asctime = /^(\w{3}) (\w{3}) ([ \d]\d) (\d\d:\d\d:\d\d) (\d{4})$/.exec(value);
  if (asctime) {
    const [, day, month, date, time, year] = asctime;
    return `${day}, ${date.trim().padStart(2, "0")} ${month} ${year} ${time} GMT`;
  }
  const old = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\d\d)-(\w{3})-(\d\d) (\d\d:\d\d:\d\d) GMT$/.exec(value);
  if (!old) return value;
  const [, day, date, month, shortYear, time] = old;
  // RFC 9110: a timestamp more than 50 years in the future refers to the
  // most recent past year with those final digits, not Date.parse's fixed pivot.
  const limit = new Date(now);
  limit.setUTCFullYear(limit.getUTCFullYear() + 50);
  let year = Math.floor(limit.getUTCFullYear() / 100) * 100 + Number(shortYear);
  const format = () => `${day.slice(0, 3)}, ${date} ${month} ${year} ${time} GMT`;
  if (Date.parse(format()) > limit.getTime()) year -= 100;
  return format();
}

/** Delay from a native provider's Retry-After header, not its diagnostic text. */
export function retryAfterHeaderMs(header: string | undefined, now = Date.now()): number | undefined {
  const value = header?.trim();
  if (!value) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(value)) {
    const ms = Number(value) * 1000;
    return Number.isFinite(ms) ? ms : undefined;
  }
  const canonical = canonicalDate(value, now);
  if (!/^\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(canonical)) return undefined;
  const time = Date.parse(canonical);
  // Round-trip to reject impossible dates, malformed delays parsed as dates,
  // and weekday mismatches. Past dates are valid hints with no wait left.
  if (!Number.isFinite(time) || new Date(time).toUTCString() !== canonical) return undefined;
  return Math.max(0, time - now);
}
