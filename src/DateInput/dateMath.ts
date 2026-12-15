export type DateValue = string;

export const FIRST_DATE = '0001-01-01';
export const LAST_DATE = '9999-12-31';

const leapYear = (year: number) =>
    year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

export function daysInMonth(year: number, month: number) {
    return month === 2
        ? leapYear(year)
            ? 29
            : 28
        : [4, 6, 9, 11].includes(month)
          ? 30
          : 31;
}

export function dateParts(date: DateValue) {
    const [year, month, day] = date.split('-').map(Number);
    return { year, month, day };
}

export function isoDate(year: number, month: number, day: number): DateValue {
    return [
        String(year).padStart(4, '0'),
        String(month).padStart(2, '0'),
        String(day).padStart(2, '0'),
    ].join('-');
}

export function isISODate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const { year, month, day } = dateParts(value);
    return (
        year >= 1 &&
        month >= 1 &&
        month <= 12 &&
        day >= 1 &&
        day <= daysInMonth(year, month)
    );
}

// UTC here is only a Gregorian calendar adapter for Intl and whole-day arithmetic.
export function calendarDate(value: DateValue) {
    const { year, month, day } = dateParts(value);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date;
}

export function localToday() {
    const date = new Date();
    return isoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function shiftDays(value: DateValue, days: number) {
    const date = calendarDate(value);
    date.setUTCDate(date.getUTCDate() + days);
    const year = date.getUTCFullYear();
    return year < 1 || year > 9999
        ? null
        : isoDate(year, date.getUTCMonth() + 1, date.getUTCDate());
}

export function shiftMonths(value: DateValue, months: number) {
    const parts = dateParts(value);
    const index = (parts.year - 1) * 12 + parts.month - 1 + months;
    if (index < 0 || index >= 9999 * 12) return null;
    const year = Math.floor(index / 12) + 1;
    const month = (index % 12) + 1;
    return isoDate(year, month, Math.min(parts.day, daysInMonth(year, month)));
}

export const monthStart = (value: DateValue) => value.slice(0, 8) + '01';

export const clampDate = (value: DateValue, min: DateValue, max: DateValue) =>
    value < min ? min : value > max ? max : value;

export function weekOffset(value: DateValue, weekStart: number) {
    return (calendarDate(value).getUTCDay() - weekStart + 7) % 7;
}

export function calendarDays(month: DateValue, weekStart: number) {
    const first = monthStart(month);
    const offset = weekOffset(first, weekStart);
    return Array.from({ length: 42 }, (_, day) =>
        shiftDays(first, day - offset),
    );
}

export function nearestDate(
    value: DateValue,
    min: DateValue,
    max: DateValue,
    isDisabled?: (date: DateValue) => boolean,
) {
    const center = clampDate(value, min, max);
    if (!isDisabled?.(center)) return center;

    const first = calendarDate(min).getTime();
    const last = calendarDate(max).getTime();
    const origin = calendarDate(center).getTime();
    const day = 86_400_000;
    const cursor = new Date(origin);
    // Visit each permitted date at most once. Prefer the future on a tie.
    for (
        let distance = day;
        origin + distance <= last || origin - distance >= first;
        distance += day
    ) {
        if (origin + distance <= last) {
            cursor.setTime(origin + distance);
            const next = cursor.toISOString().slice(0, 10);
            if (!isDisabled(next)) return next;
        }
        if (origin - distance >= first) {
            cursor.setTime(origin - distance);
            const previous = cursor.toISOString().slice(0, 10);
            if (!isDisabled(previous)) return previous;
        }
    }
    return null;
}
