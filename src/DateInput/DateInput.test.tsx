import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type FormEvent } from 'react';
import { expectNoA11yViolations } from '../test-utils';
import { DateInput, type DateValue } from './DateInput';

const getInput = () =>
    screen.getByRole<HTMLInputElement>('textbox', { name: 'Deadline' });
const getTrigger = () => screen.getByRole('button', { name: 'Open calendar' });
const setText = (value: string) =>
    fireEvent.change(getInput(), { target: { value } });
const openCalendar = async () => {
    await userEvent.click(getTrigger());
    return screen.findByRole('grid');
};

describe('DateInput editing', () => {
    it('forwards the editable input and associates the label, hint and format', () => {
        const ref = createRef<HTMLInputElement>();
        render(
            <DateInput
                ref={ref}
                id="deadline"
                label="Deadline"
                hint="Invoice deadline"
                required
            />,
        );
        expect(ref.current).toBe(getInput());
        expect(getInput()).toHaveAttribute('type', 'text');
        expect(getInput()).toBeRequired();
        expect(getInput()).toHaveAccessibleDescription(
            'Invoice deadline Date format. DD/MM/YYYY',
        );
    });

    it('commits typed and pasted dates only on blur or Enter, and dedupes a later blur', async () => {
        const onChange = vi.fn();
        const onBlur = vi.fn();
        const user = userEvent.setup();
        render(
            <DateInput label="Deadline" onChange={onChange} onBlur={onBlur} />,
        );
        await user.click(getInput());
        await user.paste('29/02/2000');
        expect(onChange).not.toHaveBeenCalled();
        await user.keyboard('{Enter}');
        expect(onChange).toHaveBeenCalledExactlyOnceWith('2000-02-29');
        await user.tab();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);

        await user.click(getInput());
        await user.clear(getInput());
        await user.tab();
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['11/03', 'incomplete'],
        ['29/02/1900', 'invalid-date'],
        ['28/02/2027', 'before-min'],
        ['01/04/2027', 'after-max'],
        ['12/03/2027', 'disabled-date'],
        ['', 'required'],
    ])(
        'keeps rejected draft %s editable and Escape restores the committed date',
        async (draft, reason) => {
            const onChange = vi.fn();
            const onInvalid = vi.fn();
            const user = userEvent.setup();
            render(
                <DateInput
                    label="Deadline"
                    defaultValue="2027-03-11"
                    min="2027-03-01"
                    max="2027-03-31"
                    isDateDisabled={(date) => date === '2027-03-12'}
                    required
                    onChange={onChange}
                    onInvalid={onInvalid}
                />,
            );
            await user.click(getInput());
            setText(draft);
            await user.keyboard('{Enter}');
            expect(onInvalid).toHaveBeenCalledExactlyOnceWith(reason, draft);
            expect(onChange).not.toHaveBeenCalled();
            expect(getInput()).toHaveValue(draft);
            expect(getInput()).toHaveAttribute('aria-invalid', 'true');
            await user.keyboard('{Escape}');
            expect(getInput()).toHaveValue('11/03/2027');
            expect(getInput()).toBeValid();
        },
    );

    it('keeps controlled edits across unrelated rerenders and replaces them on external value change', () => {
        const onChange = vi.fn();
        const { rerender } = render(
            <DateInput
                label="Deadline"
                value="2027-03-11"
                onChange={onChange}
            />,
        );
        setText('12/03');
        rerender(
            <DateInput
                label="Deadline"
                value="2027-03-11"
                onChange={onChange}
                hint="New hint"
            />,
        );
        expect(getInput()).toHaveValue('12/03');
        rerender(
            <DateInput
                label="Deadline"
                value="2027-03-15"
                onChange={onChange}
            />,
        );
        expect(getInput()).toHaveValue('15/03/2027');
        rerender(
            <DateInput
                label="Deadline"
                value="2027-03-11"
                onChange={onChange}
                min="2027-03-12"
            />,
        );
        expect(getInput()).toHaveValue('11/03/2027');
        expect(getInput()).toBeInvalid();
        expect(getInput()).toHaveAccessibleDescription(
            /on or after the minimum/,
        );
        expect(onChange).not.toHaveBeenCalled();
    });

    it('throws for malformed ISO configuration or inverted bounds', () => {
        expect(() =>
            render(<DateInput label="Deadline" defaultValue="1900-02-29" />),
        ).toThrow(RangeError);
        expect(() =>
            render(
                <DateInput
                    label="Deadline"
                    min="2027-04-01"
                    max="2027-03-01"
                />,
            ),
        ).toThrow(RangeError);
    });
});

describe('DateInput forms', () => {
    function Form({
        onSubmit,
        onChange,
        disabled,
        readOnly,
    }: {
        onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
        onChange?: (date: DateValue | null) => void;
        disabled?: boolean;
        readOnly?: boolean;
    }) {
        return (
            <form
                aria-label="Invoice"
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit?.(event);
                }}
            >
                <DateInput
                    label="Deadline"
                    name="deadline"
                    defaultValue="2027-03-11"
                    onChange={onChange}
                    disabled={disabled}
                    readOnly={readOnly}
                />
                <button type="submit">Save</button>
                <button type="reset">Reset</button>
            </form>
        );
    }
    const form = () =>
        screen.getByRole<HTMLFormElement>('form', { name: 'Invoice' });
    const data = () => new FormData(form()).get('deadline');

    it.each(['click', 'Enter', 'requestSubmit'])(
        'submits canonical draft through %s exactly once',
        async (method) => {
            const saved = vi.fn();
            const onChange = vi.fn();
            const user = userEvent.setup();
            render(<Form onChange={onChange} onSubmit={() => saved(data())} />);
            expect(data()).toBe('2027-03-11');
            await user.click(getInput());
            setText('01/04/2027');
            expect(data()).toBe('2027-04-01');
            expect(onChange).not.toHaveBeenCalled();
            if (method === 'click')
                await user.click(screen.getByRole('button', { name: 'Save' }));
            else if (method === 'Enter') await user.keyboard('{Enter}');
            else act(() => form().requestSubmit());
            expect(saved).toHaveBeenCalledExactlyOnceWith('2027-04-01');
            expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-04-01');
        },
    );

    it('blocks invalid pending drafts, and reset restores value and validation', async () => {
        const saved = vi.fn();
        const user = userEvent.setup();
        render(<Form onSubmit={saved} />);
        await user.click(getInput());
        setText('31/02/2027');
        expect(data()).toBe('');
        act(() => form().requestSubmit());
        expect(saved).not.toHaveBeenCalled();
        expect(getInput()).toBeInvalid();
        expect(getInput()).toHaveValue('31/02/2027');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(getInput()).toBeValid();
        expect(getInput()).toHaveValue('11/03/2027');
        expect(data()).toBe('2027-03-11');
    });

    it('resets a changed uncontrolled value after a native form reset', async () => {
        const changed = vi.fn();
        render(<Form onChange={changed} />);
        setText('30/04/2027');
        fireEvent.blur(getInput());
        expect(data()).toBe('2027-04-30');
        await act(async () => form().reset());
        expect(data()).toBe('2027-03-11');
        expect(getInput()).toHaveValue('11/03/2027');
        expect(changed).toHaveBeenCalledExactlyOnceWith('2027-04-30');
    });

    it('includes optional empty and read-only dates and omits disabled dates', () => {
        const { rerender } = render(<Form />);
        setText('');
        expect(data()).toBe('');
        rerender(<Form readOnly />);
        expect(getInput()).toHaveAttribute('readonly');
        expect(getTrigger()).toBeDisabled();
        expect(data()).toBe('2027-03-11');
        rerender(<Form disabled />);
        expect(getInput()).toBeDisabled();
        expect(data()).toBeNull();
    });

    it('lets the controlled parent implement reset', async () => {
        function Controlled() {
            const [date, setDate] = useState<DateValue | null>('2027-03-11');
            return (
                <form
                    aria-label="Invoice"
                    onReset={() => setDate('2027-03-10')}
                >
                    <DateInput
                        label="Deadline"
                        name="deadline"
                        value={date}
                        onChange={setDate}
                    />
                </form>
            );
        }
        render(<Controlled />);
        setText('18/03/2027');
        await act(async () => form().reset());
        expect(getInput()).toHaveValue('10/03/2027');
        expect(data()).toBe('2027-03-10');
    });
});

describe('DateInput calendar', () => {
    const props = {
        label: 'Deadline',
        today: '2027-03-15',
        defaultValue: '2027-03-11',
    };
    const day = (name: string | RegExp) =>
        screen.getByRole('button', {
            name:
                typeof name === 'string'
                    ? (label) => label.replace(',', '') === name
                    : name,
        });

    it('opens on the selection, exposes today, has one day tab stop, and passes axe', async () => {
        const { container } = render(<DateInput {...props} clearable />);
        const grid = await openCalendar();
        const selected = day('Thursday 11 March 2027');
        expect(selected).toHaveFocus();
        expect(selected.closest('td')).toHaveAttribute('aria-selected', 'true');
        expect(day('Monday 15 March 2027')).toHaveAttribute(
            'aria-current',
            'date',
        );
        expect(within(grid).getAllByRole('row')).toHaveLength(7);
        expect(
            within(grid).getAllByRole('columnheader')[0],
        ).toHaveAccessibleName('Monday');
        expect(grid.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
        await expectNoA11yViolations(container);
    });

    it('keeps grid shortcuts local, skips committing disabled dates, and restores trigger focus', async () => {
        const onChange = vi.fn();
        const otherKeys = vi.fn();
        const user = userEvent.setup();
        render(
            // This wrapper represents an ancestor's delegated keyboard shortcut.
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions
            <div onKeyDown={otherKeys}>
                <DateInput
                    {...props}
                    onChange={onChange}
                    isDateDisabled={(date) => date === '2027-03-12'}
                />
            </div>,
        );
        await openCalendar();
        await user.keyboard('{ArrowRight}');
        expect(day('Friday 12 March 2027')).toHaveFocus();
        expect(day('Friday 12 March 2027')).toHaveAttribute(
            'aria-disabled',
            'true',
        );
        await user.keyboard('{Enter}');
        expect(onChange).not.toHaveBeenCalled();
        expect(otherKeys).not.toHaveBeenCalled();
        await user.keyboard('{ArrowRight} ');
        expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-03-13');
        expect(getInput()).toHaveValue('13/03/2027');
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
        expect(getTrigger()).toHaveFocus();
    });

    it('moves across weeks and years, clamping shorter months without selecting', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(
            <DateInput
                {...props}
                defaultValue="2027-01-31"
                onChange={onChange}
            />,
        );
        await openCalendar();
        await user.keyboard('{PageDown}');
        expect(day('Sunday 28 February 2027')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(day('Monday 1 March 2027')).toHaveFocus();
        await user.keyboard('{End}');
        expect(day('Sunday 7 March 2027')).toHaveFocus();
        await user.keyboard('{Home}');
        expect(day('Monday 1 March 2027')).toHaveFocus();
        await user.keyboard('{Shift>}{PageUp}{/Shift}');
        expect(day('Sunday 1 March 2026')).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onChange).not.toHaveBeenCalled();
        expect(getTrigger()).toHaveFocus();
    });

    it('navigates directly to a bounded month/year and returns focus to the day grid', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(
            <DateInput
                {...props}
                min="2027-03-01"
                max="2028-04-01"
                onChange={onChange}
            />,
        );
        await openCalendar();
        expect(day('Previous month')).toBeDisabled();
        await user.click(day('Next month'));
        expect(day(/April 2027. Choose month/)).toBeInTheDocument();
        await user.click(day(/April 2027. Choose month/));
        const year = screen.getByRole('textbox', { name: 'Choose year' });
        await user.clear(year);
        await user.type(year, '2028');
        const month = screen.getByRole('combobox', { name: 'Choose month' });
        expect(within(month).getAllByRole('option')).toHaveLength(4);
        await user.selectOptions(month, '4');
        await user.click(day('Show month'));
        expect(day('Saturday 1 April 2028')).toHaveFocus();
        expect(day('Next month')).toBeDisabled();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('selects Today, clears optional dates, and dismisses outside without stealing focus', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(
            <>
                <DateInput {...props} clearable onChange={onChange} />
                <button>Other control</button>
            </>,
        );
        await openCalendar();
        await user.click(day('Other control'));
        expect(day('Other control')).toHaveFocus();
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
        await openCalendar();
        await user.click(day('Today'));
        expect(onChange).toHaveBeenLastCalledWith('2027-03-15');
        await openCalendar();
        await user.click(day('Clear'));
        expect(onChange.mock.calls).toEqual([['2027-03-15'], [null]]);
    });

    it('focuses the nearest eligible date or the heading when no dates are available', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <DateInput
                label="Deadline"
                today="2027-03-15"
                min="2027-03-16"
                max="2027-03-18"
            />,
        );
        await openCalendar();
        expect(day('Tuesday 16 March 2027')).toHaveFocus();
        expect(day('Today')).toBeDisabled();
        await user.keyboard('{Escape}');
        rerender(
            <DateInput
                label="Deadline"
                today="2027-03-15"
                min="2027-03-16"
                max="2027-03-18"
                required
                clearable
                isDateDisabled={() => true}
            />,
        );
        await openCalendar();
        expect(day(/March 2027. Choose month/)).toHaveFocus();
        expect(screen.getByText('No dates are available.')).toBeVisible();
        expect(
            screen.queryByRole('button', { name: 'Clear' }),
        ).not.toBeInTheDocument();
    });
});
