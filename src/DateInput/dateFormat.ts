import { calendarDate, isISODate, type DateValue } from './dateMath';

export type DateFormat = 'locale' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

const formats = {
    'DD/MM/YYYY': ['day', '/', 'month', '/', 'year'],
    'MM/DD/YYYY': ['month', '/', 'day', '/', 'year'],
    'YYYY-MM-DD': ['year', '-', 'month', '-', 'day'],
};
const slots = { day: 'DD', month: 'MM', year: 'YYYY' };
const stripDirection = (text: string) =>
    text.replace(/[\u061c\u200e\u200f\u2066-\u2069]/g, '');

export function createDateFormat(locale: string, format: DateFormat) {
    const numeric = new Intl.DateTimeFormat(locale, {
        calendar: 'gregory',
        timeZone: 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
    const parts =
        format === 'locale'
            ? numeric
                  .formatToParts(calendarDate('2006-11-23'))
                  .map(({ type, value }) =>
                      type in slots ? type : stripDirection(value),
                  )
            : formats[format];
    const numbering = new Intl.NumberFormat(numeric.resolvedOptions().locale, {
        numberingSystem: numeric.resolvedOptions().numberingSystem,
        useGrouping: false,
    });
    const digits = Array.from({ length: 10 }, (_, digit) =>
        format === 'locale' ? numbering.format(digit) : String(digit),
    );
    const digitMap = new Map(
        digits.map((digit, index) => [digit, String(index)]),
    );
    const localize = (value: string) =>
        value.replace(/\d/g, (digit) => digits[Number(digit)]);
    const normalize = (value: string) =>
        Array.from(
            stripDirection(value),
            (char) => digitMap.get(char) ?? char,
        ).join('');
    const order: string[] = [];
    const tokens = parts.flatMap((part) => {
        if (part in slots) {
            order.push(part);
            const length = slots[part as keyof typeof slots].length;
            return Array<string>(length).fill('[0-9]');
        }
        return Array.from(part, (char) =>
            char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        );
    });
    const partial = new RegExp(
        '^' +
            tokens.reduceRight(
                (suffix, token) => '(?:' + token + suffix + ')?',
                '',
            ) +
            '$',
    );
    const full = new RegExp('^' + tokens.join('') + '$');

    return {
        pattern: parts
            .map((part) => slots[part as keyof typeof slots] ?? part)
            .join(''),
        localize,
        normalize,
        format(date: DateValue | null) {
            if (!date) return '';
            const [year, month, day] = date.split('-');
            const fields: Record<string, string> = { year, month, day };
            return parts
                .map((part) => (fields[part] ? localize(fields[part]) : part))
                .join('');
        },
        parse(
            text: string,
        ): { date: DateValue } | { reason: 'incomplete' | 'invalid-date' } {
            const normalized = normalize(text.trim());
            if (!full.test(normalized)) {
                return {
                    reason: partial.test(normalized)
                        ? 'incomplete'
                        : 'invalid-date',
                };
            }
            const values: Record<string, string> = {};
            const numericText = normalized.replace(/\D/g, '');
            let offset = 0;
            for (const field of order) {
                const length = slots[field as keyof typeof slots].length;
                values[field] = numericText.slice(offset, offset + length);
                offset += length;
            }
            const date = [values.year, values.month, values.day].join('-');
            return isISODate(date) ? { date } : { reason: 'invalid-date' };
        },
    };
}

type WeekLocale = Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
};

export function localeWeekStart(locale: string) {
    const region = new Intl.Locale(locale).maximize() as WeekLocale;
    const week = region.getWeekInfo?.() ?? region.weekInfo;
    return week
        ? week.firstDay % 7
        : ['US', 'CA', 'BR'].includes(region.region ?? '')
          ? 0
          : 1;
}

export function calendarFormatter(
    locale: string,
    options: Intl.DateTimeFormatOptions,
) {
    const formatter = new Intl.DateTimeFormat(locale, {
        ...options,
        calendar: 'gregory',
        timeZone: 'UTC',
    });
    return (date: DateValue) => formatter.format(calendarDate(date));
}
