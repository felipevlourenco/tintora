'use client';

import {
    forwardRef,
    useId,
    useImperativeHandle,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type FocusEventHandler,
} from 'react';
import { IconButton } from '../IconButton/IconButton';
import { Modal } from '../Modal/Modal';
import { Popover } from '../Popover/Popover';
import { RequiredMark } from '../TextField/RequiredMark';
import '../TextField/TextField.css';
import { clsx } from '../utils/clsx';
import { CalendarIcon, DateCalendar } from './DateCalendar';
import {
    createDateFormat,
    localeWeekStart,
    type DateFormat,
} from './dateFormat';
import {
    FIRST_DATE,
    LAST_DATE,
    isISODate,
    localToday,
    nearestDate,
    type DateValue,
} from './dateMath';
import { dateInputLabels, type DateInputLabels } from './labels';
import './DateInput.css';

export type { DateValue, DateInputLabels };

export type DateInputInvalidReason =
    | 'incomplete'
    | 'invalid-date'
    | 'before-min'
    | 'after-max'
    | 'disabled-date'
    | 'required';

interface DateInputBaseProps {
    id?: string;
    name?: string;
    label: string;
    hint?: string;
    error?: string;
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    clearable?: boolean;
    min?: DateValue;
    max?: DateValue;
    isDateDisabled?: (date: DateValue) => boolean;
    locale?: string;
    format?: DateFormat;
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    today?: DateValue;
    placeholder?: string;
    labels?: Partial<DateInputLabels>;
    className?: string;
    onInvalid?: (reason: DateInputInvalidReason, text: string) => void;
    onBlur?: FocusEventHandler<HTMLInputElement>;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
}

export type DateInputProps = DateInputBaseProps &
    (
        | {
              value: DateValue | null;
              defaultValue?: never;
              onChange: (value: DateValue | null) => void;
          }
        | {
              value?: never;
              defaultValue?: DateValue | null;
              onChange?: (value: DateValue | null) => void;
          }
    );

type Validation =
    | { date: DateValue | null; reason?: never }
    | { date?: never; reason: DateInputInvalidReason };

const reasonLabel = {
    incomplete: 'incompleteDate',
    'invalid-date': 'invalidDate',
    'before-min': 'beforeMin',
    'after-max': 'afterMax',
    'disabled-date': 'disabledDate',
    required: 'required',
} satisfies Record<DateInputInvalidReason, keyof DateInputLabels>;

const compactCalendar = '(max-width: 480px), (pointer: coarse)';
function subscribeCompact(listener: () => void) {
    const query = window.matchMedia?.(compactCalendar);
    query?.addEventListener('change', listener);
    return () => query?.removeEventListener('change', listener);
}
const isCompact = () => window.matchMedia?.(compactCalendar).matches ?? false;
const isCompactOnServer = () => false;

function checkISO(prop: string, value: DateValue | null | undefined) {
    if (value != null && !isISODate(value)) {
        throw new RangeError(
            `DateInput ${prop} must be a Gregorian date in YYYY-MM-DD format (0001–9999).`,
        );
    }
}

export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
    function DateInput(
        {
            id,
            name,
            label,
            hint,
            error,
            size = 'large',
            disabled,
            readOnly,
            required,
            clearable,
            min = FIRST_DATE,
            max = LAST_DATE,
            isDateDisabled,
            locale = 'en-GB',
            format = 'locale',
            weekStartsOn,
            today,
            placeholder,
            labels: labelOverrides,
            className,
            value,
            defaultValue,
            onChange,
            onInvalid,
            onBlur,
            'aria-describedby': describedBy,
            'aria-invalid': ariaInvalid,
        },
        forwardedRef,
    ) {
        checkISO('min', min);
        checkISO('max', max);
        checkISO('today', today);
        checkISO('value', value);
        checkISO('defaultValue', defaultValue);
        if (min > max)
            throw new RangeError('DateInput min must be on or before max.');

        const generatedId = useId();
        const inputId = id ?? generatedId;
        const messageId = `${inputId}-message`;
        const formatId = `${inputId}-format`;
        const dialogId = `${inputId}-calendar`;
        const inputRef = useRef<HTMLInputElement>(null);
        const hiddenRef = useRef<HTMLInputElement>(null);
        const anchorRef = useRef<HTMLDivElement>(null);
        const submittedDraft = useRef<string | null>(null);
        useImperativeHandle(forwardedRef, () => inputRef.current!, []);

        const controlled = value !== undefined;
        const [internalValue, setInternalValue] = useState(
            defaultValue ?? null,
        );
        const committed = controlled ? value : internalValue;
        const codec = useMemo(
            () => createDateFormat(locale, format),
            [locale, format],
        );
        const labels = dateInputLabels(locale, labelOverrides);
        const formatted = codec.format(committed);
        const source = JSON.stringify([committed, locale, format]);
        const [edit, setEdit] = useState({
            source,
            text: null as string | null,
            report: false,
        });
        const [picker, setPicker] = useState<{
            initialDay: DateValue | null;
        } | null>(null);
        const mobile = useSyncExternalStore(
            subscribeCompact,
            isCompact,
            isCompactOnServer,
        );
        const canEdit = !disabled && !readOnly;
        const open = canEdit && picker !== null;
        const currentDay = today ?? localToday();

        if (edit.source !== source)
            setEdit({ source, text: null, report: false });
        if (!canEdit && picker) setPicker(null);

        function restriction(
            date: DateValue,
        ): DateInputInvalidReason | undefined {
            if (date < min) return 'before-min';
            if (date > max) return 'after-max';
            if (isDateDisabled?.(date)) return 'disabled-date';
        }

        function validate(text: string): Validation {
            if (!text.trim())
                return required ? { reason: 'required' } : { date: null };
            const parsed = codec.parse(text);
            if ('reason' in parsed) return parsed;
            const reason = restriction(parsed.date);
            return reason ? { reason } : parsed;
        }

        function syncForm(result: Validation) {
            inputRef.current?.setCustomValidity(
                canEdit && result.reason
                    ? labels[reasonLabel[result.reason]]
                    : '',
            );
            // While editing, FormData sees a valid draft or empty data. Read-only
            // controls always contribute their canonical value.
            if (hiddenRef.current)
                hiddenRef.current.value =
                    (readOnly ? committed : result.date) ?? '';
        }

        function commit(date: DateValue | null) {
            setEdit({ source, text: null, report: false });
            if (date !== committed) {
                if (!controlled) setInternalValue(date);
                onChange?.(date);
            }
        }

        function commitText(text: string) {
            const result = validate(text);
            syncForm(result);
            if (result.reason) {
                setEdit({ source, text, report: true });
                onInvalid?.(result.reason, text);
                return false;
            }
            // Enter may be followed by a native submit event before React renders.
            if (submittedDraft.current !== text) {
                submittedDraft.current = text;
                commit(result.date);
            }
            return true;
        }

        const text =
            edit.source === source ? (edit.text ?? formatted) : formatted;
        const draftResult = canEdit ? validate(text) : { date: committed };
        const externalReason = committed ? restriction(committed) : undefined;
        const visibleReason =
            canEdit && edit.report ? draftResult.reason : externalReason;
        const shownError =
            error ||
            (visibleReason ? labels[reasonLabel[visibleReason]] : undefined);
        const message = shownError ?? hint;

        useLayoutEffect(() => {
            submittedDraft.current = null;
        }, [source]);

        useLayoutEffect(() => {
            syncForm(draftResult);
            const input = inputRef.current;
            const form = input?.form;
            if (!input || !form) return;
            const handleSubmit = (event: Event) => {
                if (canEdit && !commitText(input.value)) event.preventDefault();
            };
            const handleReset = (event: Event) => {
                if (controlled) return;
                queueMicrotask(() => {
                    if (event.defaultPrevented || inputRef.current !== input)
                        return;
                    const resetValue = defaultValue ?? null;
                    const resetText = codec.format(resetValue);
                    const result = canEdit
                        ? validate(resetText)
                        : { date: resetValue };
                    submittedDraft.current = null;
                    input.value = resetText;
                    syncForm(result);
                    if (readOnly && hiddenRef.current)
                        hiddenRef.current.value = resetValue ?? '';
                    setInternalValue(resetValue);
                    setEdit({ source, text: null, report: false });
                    setPicker(null);
                });
            };
            form.addEventListener('submit', handleSubmit, true);
            form.addEventListener('reset', handleReset);
            return () => {
                form.removeEventListener('submit', handleSubmit, true);
                form.removeEventListener('reset', handleReset);
            };
        });

        function closePicker() {
            setPicker(null);
        }

        function openPicker() {
            const openingDay = today ?? localToday();
            const initialDay =
                committed && !restriction(committed)
                    ? committed
                    : !restriction(openingDay)
                      ? openingDay
                      : nearestDate(openingDay, min, max, isDateDisabled);
            setPicker({ initialDay });
        }

        const calendar = open && (
            <DateCalendar
                initialDay={picker.initialDay}
                today={currentDay}
                selected={committed}
                min={min}
                max={max}
                locale={locale}
                weekStart={weekStartsOn ?? localeWeekStart(locale)}
                labels={labels}
                clearable={Boolean(clearable && !required)}
                isSelectable={(date) => !restriction(date)}
                onSelect={(date) => {
                    syncForm({ date });
                    submittedDraft.current = null;
                    commit(date);
                    closePicker();
                }}
                onClose={closePicker}
            />
        );
        const trigger = (
            <IconButton
                variant="nav"
                className="tintora-date-input__trigger"
                aria-label={labels.openCalendar}
                icon={<CalendarIcon />}
                disabled={!canEdit}
                {...(mobile && {
                    'aria-haspopup': 'dialog',
                    'aria-expanded': open,
                    'aria-controls': open ? dialogId : undefined,
                    onClick: (event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        openPicker();
                    },
                })}
            />
        );

        return (
            <div
                ref={anchorRef}
                className={clsx(
                    'tintora-textfield',
                    'tintora-date-input',
                    disabled && 'tintora-textfield--disabled',
                    className,
                )}
            >
                <label htmlFor={inputId} className="tintora-textfield__label">
                    {label}
                    <RequiredMark show={required} />
                </label>
                <div
                    className={clsx(
                        'tintora-textfield__input',
                        `tintora-textfield__input--${size}`,
                        'tintora-date-input__field',
                    )}
                    aria-invalid={Boolean(shownError) || ariaInvalid}
                    data-disabled={!canEdit || undefined}
                    data-open={open || undefined}
                >
                    <input
                        ref={inputRef}
                        id={inputId}
                        type="text"
                        lang={locale}
                        inputMode={mobile ? 'text' : 'numeric'}
                        autoComplete="off"
                        className="tintora-date-input__input"
                        disabled={disabled}
                        readOnly={readOnly}
                        required={required}
                        placeholder={placeholder ?? codec.pattern}
                        value={text}
                        aria-invalid={Boolean(shownError) || ariaInvalid}
                        aria-describedby={clsx(
                            message && messageId,
                            formatId,
                            describedBy,
                        )}
                        onChange={(event) => {
                            const text = event.currentTarget.value;
                            submittedDraft.current = null;
                            setEdit({ ...edit, text });
                            syncForm(validate(text));
                        }}
                        onBlur={(event) => {
                            if (canEdit) commitText(event.currentTarget.value);
                            onBlur?.(event);
                        }}
                        onInvalid={(event) => {
                            if (canEdit) commitText(event.currentTarget.value);
                        }}
                        onKeyDown={(event) => {
                            if (!canEdit || event.nativeEvent.isComposing)
                                return;
                            if (
                                event.key === 'Enter' &&
                                !commitText(event.currentTarget.value)
                            ) {
                                event.preventDefault();
                            } else if (
                                event.key === 'Escape' &&
                                edit.text !== null &&
                                !open
                            ) {
                                event.preventDefault();
                                event.stopPropagation();
                                submittedDraft.current = null;
                                syncForm(validate(formatted));
                                setEdit({ source, text: null, report: false });
                            }
                        }}
                    />
                    {mobile ? (
                        trigger
                    ) : (
                        <Popover
                            trigger={trigger}
                            open={open}
                            onOpenChange={(next) =>
                                next ? openPicker() : closePicker()
                            }
                            title={labels.calendarTitle}
                            anchorRef={anchorRef}
                            keepInViewport
                            className="tintora-date-input__popover"
                        >
                            {calendar}
                        </Popover>
                    )}
                </div>
                <span id={formatId} className="tintora-date-input__format">
                    {labels.formatHint}. {codec.pattern}
                </span>
                {message && (
                    <span
                        id={messageId}
                        className={clsx(
                            'tintora-textfield__hint',
                            shownError && 'tintora-textfield__hint--error',
                        )}
                    >
                        {message}
                    </span>
                )}
                <span className="tintora-date-input__format" role="status">
                    {shownError}
                </span>
                {name && (
                    <input
                        ref={hiddenRef}
                        type="hidden"
                        name={name}
                        defaultValue={committed ?? ''}
                        disabled={disabled}
                    />
                )}
                {mobile && (
                    <Modal
                        id={dialogId}
                        className="tintora-date-input__modal"
                        open={open}
                        size="sm"
                        title={labels.calendarTitle}
                        closeLabel={labels.close}
                        onClose={closePicker}
                    >
                        {calendar}
                    </Modal>
                )}
            </div>
        );
    },
);
