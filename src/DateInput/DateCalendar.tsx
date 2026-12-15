'use client';

import {
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { clsx } from '../utils/clsx';
import { calendarFormatter } from './dateFormat';
import {
    calendarDays,
    clampDate,
    dateParts,
    daysInMonth,
    isoDate,
    monthStart,
    shiftDays,
    shiftMonths,
    weekOffset,
    type DateValue,
} from './dateMath';
import type { DateInputLabels } from './labels';

export function CalendarIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v4m10-4v4M3 10h18m-14 4h.01m4.99 0h.01m4.99 0h.01M7 17h.01m4.99 0h.01m4.99 0h.01" />
        </svg>
    );
}

function Chevron({ direction }: { direction: 'previous' | 'next' | 'down' }) {
    return (
        <svg
            className={clsx(
                direction !== 'down' && 'tintora-date-calendar__direction',
            )}
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path
                d={
                    {
                        previous: 'm15 6-6 6 6 6',
                        next: 'm9 6 6 6-6 6',
                        down: 'm6 9 6 6 6-6',
                    }[direction]
                }
            />
        </svg>
    );
}

interface DateCalendarProps {
    initialDay: DateValue | null;
    selected: DateValue | null;
    today: DateValue;
    min: DateValue;
    max: DateValue;
    locale: string;
    weekStart: number;
    labels: Required<DateInputLabels>;
    clearable: boolean;
    isSelectable: (date: DateValue) => boolean;
    onSelect: (date: DateValue | null) => void;
    onClose: () => void;
}

export function DateCalendar({
    initialDay,
    selected,
    today,
    min,
    max,
    locale,
    weekStart,
    labels,
    clearable,
    isSelectable,
    onSelect,
    onClose,
}: DateCalendarProps) {
    const [activeDay, setActiveDay] = useState(initialDay);
    const [view, setView] = useState(initialDay ?? clampDate(today, min, max));
    const [choosing, setChoosing] = useState(false);
    const [yearText, setYearText] = useState('');
    const [chosenMonth, setChosenMonth] = useState(1);
    const gridRef = useRef<HTMLTableElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const yearRef = useRef<HTMLInputElement>(null);
    const focusGrid = useRef(false);
    const headingId = useId();
    const yearId = useId();
    const month = monthStart(clampDate(view, min, max));
    const focusDay = activeDay && clampDate(activeDay, min, max);
    const firstMonth = monthStart(min);
    const lastMonth = monthStart(max);
    const format = useMemo(
        () => ({
            heading: calendarFormatter(locale, {
                month: 'long',
                year: 'numeric',
            }),
            month: calendarFormatter(locale, { month: 'long' }),
            weekday: calendarFormatter(locale, { weekday: 'short' }),
            fullWeekday: calendarFormatter(locale, { weekday: 'long' }),
            fullDate: calendarFormatter(locale, { dateStyle: 'full' }),
            day: new Intl.NumberFormat(locale, { useGrouping: false }),
        }),
        [locale],
    );
    const days = calendarDays(month, weekStart);
    const hasDates = days.some((date) => date !== null && isSelectable(date));

    useLayoutEffect(() => {
        if (!focusGrid.current) return;
        focusGrid.current = false;
        (
            gridRef.current?.querySelector<HTMLElement>(
                'button[tabindex="0"]',
            ) ?? headingRef.current?.querySelector('button')
        )?.focus();
    });
    useLayoutEffect(() => {
        if (choosing) yearRef.current?.focus();
    }, [choosing]);

    function moveTo(date: DateValue, focus: boolean) {
        const bounded = clampDate(date, min, max);
        focusGrid.current = focus && bounded !== focusDay;
        setActiveDay(bounded);
        setView(bounded);
    }

    function changeMonth(months: number) {
        const target = shiftMonths(
            focusDay ?? clampDate(view, min, max),
            months,
        );
        if (
            !target ||
            monthStart(target) < firstMonth ||
            monthStart(target) > lastMonth
        )
            return;
        moveTo(target, false);
        if (monthStart(target) === (months < 0 ? firstMonth : lastMonth)) {
            headingRef.current?.querySelector('button')?.focus();
        }
    }

    function handleGridKey(
        event: KeyboardEvent<HTMLButtonElement>,
        date: DateValue,
    ) {
        const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
        let target: DateValue | null;
        switch (event.key) {
            case 'ArrowLeft':
                target = shiftDays(date, rtl ? 1 : -1);
                break;
            case 'ArrowRight':
                target = shiftDays(date, rtl ? -1 : 1);
                break;
            case 'ArrowUp':
                target = shiftDays(date, -7);
                break;
            case 'ArrowDown':
                target = shiftDays(date, 7);
                break;
            case 'Home':
                target = shiftDays(date, -weekOffset(date, weekStart)) ?? min;
                break;
            case 'End':
                target =
                    shiftDays(date, 6 - weekOffset(date, weekStart)) ?? max;
                break;
            case 'PageUp':
                target = shiftMonths(date, event.shiftKey ? -12 : -1);
                break;
            case 'PageDown':
                target = shiftMonths(date, event.shiftKey ? 12 : 1);
                break;
            case 'Enter':
            case ' ':
                event.preventDefault();
                event.stopPropagation();
                if (isSelectable(date)) onSelect(date);
                return;
            default:
                return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (target) moveTo(target, true);
    }

    function toggleChooser() {
        if (!choosing) {
            const { year, month: currentMonth } = dateParts(month);
            setYearText(String(year));
            setChosenMonth(currentMonth);
        }
        setChoosing(!choosing);
    }

    const year = /^\d{1,4}$/.test(yearText) ? Number(yearText) : 0;
    const minParts = dateParts(min);
    const maxParts = dateParts(max);
    const firstOption = year === minParts.year ? minParts.month : 1;
    const lastOption = year === maxParts.year ? maxParts.month : 12;
    const monthOption = Math.max(
        firstOption,
        Math.min(lastOption, chosenMonth),
    );
    const validYear = year >= minParts.year && year <= maxParts.year;

    function chooseMonth() {
        if (!validYear) return;
        const day = dateParts(focusDay ?? view).day;
        moveTo(
            isoDate(
                year,
                monthOption,
                Math.min(day, daysInMonth(year, monthOption)),
            ),
            false,
        );
        focusGrid.current = true;
        setChoosing(false);
    }

    return (
        // Escape also works on the header/footer controls and stays inside a nested overlay.
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
            className="tintora-date-calendar"
            lang={locale}
            onKeyDown={(event) => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    onClose();
                }
            }}
        >
            <div className="tintora-date-calendar__header">
                <IconButton
                    variant="nav"
                    icon={<Chevron direction="previous" />}
                    aria-label={labels.previousMonth}
                    disabled={choosing || month === firstMonth}
                    onClick={() => changeMonth(-1)}
                />
                <h2 ref={headingRef}>
                    <Button
                        variant="ghost"
                        className="tintora-date-calendar__heading"
                        data-autofocus={focusDay === null ? '' : undefined}
                        aria-expanded={choosing}
                        aria-label={`${format.heading(month)}. ${labels.chooseMonth} / ${labels.chooseYear}`}
                        trailingIcon={<Chevron direction="down" />}
                        onClick={toggleChooser}
                    >
                        <span
                            id={headingId}
                            aria-live="polite"
                            aria-atomic="true"
                        >
                            {format.heading(month)}
                        </span>
                    </Button>
                </h2>
                <IconButton
                    variant="nav"
                    icon={<Chevron direction="next" />}
                    aria-label={labels.nextMonth}
                    disabled={choosing || month === lastMonth}
                    onClick={() => changeMonth(1)}
                />
            </div>
            {choosing ? (
                <div className="tintora-date-calendar__chooser">
                    <div className="tintora-textfield">
                        <label
                            htmlFor={yearId}
                            className="tintora-textfield__label"
                        >
                            {labels.chooseYear}
                        </label>
                        <input
                            ref={yearRef}
                            id={yearId}
                            aria-describedby={`${yearId}-bounds`}
                            className="tintora-textfield__input tintora-textfield__input--medium"
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={yearText}
                            onChange={(event) =>
                                setYearText(event.currentTarget.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    chooseMonth();
                                }
                            }}
                        />
                        <span
                            id={`${yearId}-bounds`}
                            className="tintora-textfield__hint"
                        >
                            {minParts.year}–{maxParts.year}
                        </span>
                    </div>
                    <label className="tintora-textfield">
                        <span className="tintora-textfield__label">
                            {labels.chooseMonth}
                        </span>
                        <select
                            className="tintora-textfield__input tintora-textfield__input--medium"
                            value={monthOption}
                            onChange={(event) =>
                                setChosenMonth(
                                    Number(event.currentTarget.value),
                                )
                            }
                        >
                            {Array.from(
                                { length: lastOption - firstOption + 1 },
                                (_, index) => {
                                    const option = firstOption + index;
                                    return (
                                        <option key={option} value={option}>
                                            {format.month(
                                                isoDate(2000, option, 1),
                                            )}
                                        </option>
                                    );
                                },
                            )}
                        </select>
                    </label>
                    <Button
                        variant="secondary"
                        disabled={!validYear}
                        onClick={chooseMonth}
                    >
                        {labels.showMonth}
                    </Button>
                </div>
            ) : (
                <table
                    role="grid"
                    ref={gridRef}
                    className="tintora-date-calendar__grid"
                    aria-labelledby={headingId}
                >
                    <thead>
                        <tr>
                            {Array.from({ length: 7 }, (_, index) => {
                                // 2 January 2000 was a Sunday.
                                const date = isoDate(
                                    2000,
                                    1,
                                    2 + ((weekStart + index) % 7),
                                );
                                return (
                                    <th
                                        scope="col"
                                        key={date}
                                        aria-label={format.fullWeekday(date)}
                                    >
                                        {format.weekday(date)}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: 6 }, (_, week) => (
                            <tr key={week}>
                                {days
                                    .slice(week * 7, week * 7 + 7)
                                    .map((date, index) => {
                                        if (!date)
                                            return (
                                                <td
                                                    key={index}
                                                    aria-disabled="true"
                                                />
                                            );
                                        const available = isSelectable(date);
                                        const focused = date === focusDay;
                                        return (
                                            <td
                                                key={index}
                                                aria-selected={
                                                    date === selected
                                                }
                                            >
                                                <button
                                                    className={clsx(
                                                        'tintora-date-calendar__day',
                                                        monthStart(date) !==
                                                            month &&
                                                            'tintora-date-calendar__day--adjacent',
                                                    )}
                                                    type="button"
                                                    aria-label={format.fullDate(
                                                        date,
                                                    )}
                                                    aria-current={
                                                        date === today
                                                            ? 'date'
                                                            : undefined
                                                    }
                                                    aria-disabled={
                                                        !available || undefined
                                                    }
                                                    tabIndex={focused ? 0 : -1}
                                                    data-autofocus={
                                                        focused ? '' : undefined
                                                    }
                                                    onKeyDown={(event) =>
                                                        handleGridKey(
                                                            event,
                                                            date,
                                                        )
                                                    }
                                                    onClick={() => {
                                                        if (available)
                                                            onSelect(date);
                                                    }}
                                                >
                                                    {format.day.format(
                                                        dateParts(date).day,
                                                    )}
                                                </button>
                                            </td>
                                        );
                                    })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {!choosing && !hasDates && (
                <p className="tintora-date-calendar__empty" role="status">
                    {labels.noDates}
                </p>
            )}
            <div className="tintora-date-calendar__footer">
                <Button
                    variant="ghost"
                    size="large"
                    disabled={!isSelectable(today)}
                    onClick={() => onSelect(today)}
                >
                    {labels.today}
                </Button>
                {clearable && (
                    <Button
                        variant="ghost"
                        size="large"
                        onClick={() => onSelect(null)}
                    >
                        {labels.clear}
                    </Button>
                )}
            </div>
        </div>
    );
}
