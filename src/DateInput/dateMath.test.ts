import { createDateFormat, localeWeekStart } from './dateFormat';
import {
    calendarDays,
    isISODate,
    nearestDate,
    shiftDays,
    shiftMonths,
} from './dateMath';

describe('Gregorian calendar dates', () => {
    it.each([
        ['2000-02-29', true],
        ['1900-02-29', false],
        ['0001-01-01', true],
        ['0096-02-29', true],
        ['0000-01-01', false],
        ['9999-12-31', true],
        ['10000-01-01', false],
        ['2027-02-31', false],
        ['2027-00-25', false],
        ['2027-3-01', false],
        ['2027-03-00', false],
    ])('validates %s', (value, valid) => {
        expect(isISODate(value)).toBe(valid);
    });

    it('shifts across month/year boundaries and daylight-saving transitions', () => {
        expect(shiftDays('2026-12-31', 1)).toBe('2027-01-01');
        expect(shiftDays('0099-12-31', 1)).toBe('0100-01-01');
        expect(shiftDays('2027-03-28', 1)).toBe('2027-03-29');
        expect(shiftDays('2027-11-07', 1)).toBe('2027-11-08');
        expect(shiftMonths('2028-01-31', 1)).toBe('2028-02-29');
        expect(shiftMonths('2000-02-29', -12)).toBe('1999-02-28');
        expect(shiftDays('0001-01-01', -1)).toBeNull();
        expect(shiftMonths('9999-12-31', 1)).toBeNull();
    });

    it('renders six weeks and includes adjacent dates', () => {
        const dates = calendarDays('2027-03-11', 1);
        expect(dates).toHaveLength(42);
        expect(dates[0]).toBe('2027-03-01');
        expect(dates[41]).toBe('2027-04-11');
        expect(calendarDays('0001-01-01', 0)[0]).toBeNull();
        expect(calendarDays('9999-12-31', 1)[41]).toBeNull();
    });

    it('finds the nearest date and exhausts a range with no available days', () => {
        const min = '2027-03-01';
        const max = '2027-03-11';
        expect(
            nearestDate(
                '2027-03-05',
                min,
                max,
                (d) => !['2027-03-04', '2027-03-06'].includes(d),
            ),
        ).toBe('2027-03-06');
        const unavailable = vi.fn(() => true);
        expect(nearestDate('2027-03-05', min, max, unavailable)).toBeNull();
        expect(unavailable).toHaveBeenCalledTimes(11);
    });
});

describe('numeric date formats', () => {
    it.each([
        ['en-GB', '29/02/0096'],
        ['en-US', '02/29/0096'],
        ['nl-NL', '29-02-0096'],
        ['pt-BR', '29/02/0096'],
        ['ar-EG', '٢٩/٠٢/٠٠٩٦'],
    ])('round-trips early years in %s', (locale, text) => {
        const codec = createDateFormat(locale, 'locale');
        expect(codec.format('0096-02-29')).toBe(text);
        expect(codec.parse(text)).toEqual({ date: '0096-02-29' });
    });

    it('accepts bidi marks and ASCII input for a localized numbering system', () => {
        const codec = createDateFormat('ar-EG', 'locale');
        expect(codec.parse('١١\u200f/٠٣\u200f/٢٠٢٧')).toEqual({
            date: '2027-03-11',
        });
        expect(codec.parse('11/03/2027')).toEqual({ date: '2027-03-11' });
    });

    it('rejects invalid dates, format mismatches, and incomplete edits', () => {
        const codec = createDateFormat('ar-EG', 'YYYY-MM-DD');
        expect(codec.format('2027-03-11')).toBe('2027-03-11');
        expect(codec.parse('2027-02-29')).toEqual({ reason: 'invalid-date' });
        expect(codec.parse('2027-02-')).toEqual({ reason: 'incomplete' });
        expect(codec.parse('2027/02/28')).toEqual({ reason: 'invalid-date' });
        expect(codec.parse('02-28-2027')).toEqual({ reason: 'invalid-date' });
        expect(
            createDateFormat('en-US', 'DD/MM/YYYY').parse('11/03/2027'),
        ).toEqual({ date: '2027-03-11' });
        expect(localeWeekStart('en-GB')).toBe(1);
        expect(localeWeekStart('en-US')).toBe(0);
    });
});
