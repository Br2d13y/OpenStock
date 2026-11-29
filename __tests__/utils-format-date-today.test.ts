import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const FAKE_DATE_ISO = '2042-07-19T12:00:00Z'; // Saturday, July 19, 2042 (UTC) - fictional fixed date
const FAKE_DATE_YEAR = '2042';

async function importFormatDateToday(): Promise<string> {
  // formatDateToday is a module-level constant evaluated once at import,
  // so we must reset modules and set the clock before importing.
  vi.resetModules();
  const mod = await import('@/lib/utils');
  return mod.formatDateToday;
}

describe('formatDateToday', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FAKE_DATE_ISO));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is a non-empty string', async () => {
    const value = await importFormatDateToday();
    expect(typeof value).toBe('string');
    expect(value.length).toBeGreaterThan(0);
  });

  it('matches the weekday, Month D, YYYY shape with a full weekday name and a full month name', async () => {
    const value = await importFormatDateToday();
    // Source: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    // Expected shape example: "Saturday, July 19, 2042"
    const shape = /^[A-Z][a-z]+, [A-Z][a-z]+ \d{1,2}, \d{4}$/;
    expect(value).toMatch(shape);

    // Format from source: "Weekday, Month D, YYYY" (e.g. "Saturday, July 19, 2042")
    const parts = value.split(', ');
    expect(parts).toHaveLength(3);
    const [weekdayPart, monthDayPart, yearPart] = parts;

    // Full weekday name (e.g. "Saturday"), not abbreviated
    const knownWeekdays = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    expect(knownWeekdays).toContain(weekdayPart);

    // Full month name and day (e.g. "July 19")
    const monthDayMatch = monthDayPart.match(/^([A-Z][a-z]+) (\d{1,2})$/);
    expect(monthDayMatch).not.toBeNull();
    const monthName = monthDayMatch![1];
    const knownMonths = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    expect(knownMonths).toContain(monthName);

    // Year is 4 digits
    expect(yearPart).toMatch(/^\d{4}$/);
  });

  it('contains the year of the faked clock date', async () => {
    const value = await importFormatDateToday();
    expect(value).toContain(FAKE_DATE_YEAR);
  });

  it('contains no time component and no comma-separated clock digits', async () => {
    const value = await importFormatDateToday();
    // Should not contain time separators or AM/PM markers
    expect(value).not.toMatch(/\d{1,2}:\d{2}/);
    expect(value).not.toMatch(/\bAM\b|\bPM\b|\bam\b|\bpm\b/);
    // Should not contain GMT/UTC offset markers typical of time strings
    expect(value).not.toMatch(/GMT|UTC[+-]/);
  });

  it('two separate imports with the same faked date produce identical strings', async () => {
    const first = await importFormatDateToday();
    // Keep same faked clock; resetModules happens inside helper for a fresh evaluation
    const second = await importFormatDateToday();
    expect(first).toBe(second);
    expect(first).toBe('Saturday, July 19, 2042');
  });
});
