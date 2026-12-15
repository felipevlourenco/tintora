import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { Modal } from '../Modal/Modal';
import { DateInput, type DateValue } from './DateInput';

const meta = {
    title: 'Components/DateInput',
    component: DateInput,
    tags: ['autodocs'],
    args: { label: 'Payment deadline', hint: 'Select the invoice due date.' },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof DateInput>;
export default meta;
type Story = StoryObj<typeof meta>;

const invoice = {
    defaultValue: '2027-03-11',
    today: '2027-03-15',
    clearable: true,
} as const;

export const Empty: Story = {};
export const Filled: Story = { args: invoice };
export const Error: Story = {
    args: { ...invoice, error: 'The invoice is already overdue.' },
};
export const Disabled: Story = { args: { ...invoice, disabled: true } };
export const ReadOnly: Story = { args: { ...invoice, readOnly: true } };
export const WithLimits: Story = {
    args: {
        ...invoice,
        min: '2027-03-10',
        max: '2027-04-04',
        isDateDisabled: (date) => {
            const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
            return weekday === 0 || weekday === 6;
        },
    },
};

export const Sizes: Story = {
    render: () => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <DateInput label="Small" size="small" {...invoice} />
            <DateInput label="Medium" size="medium" {...invoice} />
            <DateInput label="Large" size="large" {...invoice} />
        </div>
    ),
};

export const Locales: Story = {
    render: () => (
        <div style={{ display: 'grid', gap: 12 }}>
            <DateInput
                label="Payment deadline (UK)"
                locale="en-GB"
                {...invoice}
            />
            <DateInput
                label="Payment deadline (US)"
                locale="en-US"
                {...invoice}
            />
            <DateInput label="Betaaldatum" locale="nl-NL" {...invoice} />
            <DateInput label="Data de vencimento" locale="pt-BR" {...invoice} />
        </div>
    ),
};

function ControlledForm() {
    const [value, setValue] = useState<DateValue | null>('2027-03-11');
    const [submitted, setSubmitted] = useState<string | null>(null);
    return (
        <form
            style={{ display: 'grid', gap: 12 }}
            onSubmit={(event) => {
                event.preventDefault();
                setSubmitted(
                    String(new FormData(event.currentTarget).get('deadline')),
                );
            }}
        >
            <DateInput
                label="Payment deadline"
                name="deadline"
                value={value}
                onChange={setValue}
                required
            />
            <Button variant="primary" type="submit">
                Save
            </Button>
            <Button
                variant="ghost"
                onClick={(event) => event.currentTarget.form?.requestSubmit()}
            >
                Request submit
            </Button>
            {submitted !== null && (
                <output aria-label="Submitted date">{submitted}</output>
            )}
        </form>
    );
}

export const Controlled: Story = { render: () => <ControlledForm /> };

const openCalendar: NonNullable<Story['play']> = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
        canvas.getByRole('button', { name: 'Open calendar' }),
    );
    await canvas.findByRole('grid');
};

export const DarkCalendar: Story = {
    args: { ...invoice, required: false },
    globals: { theme: 'dark' },
    decorators: [
        (Story) => (
            <div
                style={{
                    display: 'grid',
                    inlineSize: 'min(22.5rem, calc(100vw - 32px))',
                }}
            >
                <Story />
            </div>
        ),
    ],
    play: openCalendar,
};

export const Mobile: Story = {
    args: invoice,
    globals: { viewport: { value: 'mobile1', isRotated: false } },
    play: openCalendar,
};

export const Keyboard: Story = {
    args: invoice,
    play: async (context) => {
        await openCalendar(context);
        const canvas = within(context.canvasElement);
        await userEvent.keyboard('{ArrowRight}{Enter}');
        await expect(canvas.getByRole('textbox')).toHaveValue('12/03/2027');
        await expect(
            canvas.getByRole('button', { name: 'Open calendar' }),
        ).toHaveFocus();
    },
};

function NestedExample() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant="secondary" onClick={() => setOpen(true)}>
                Edit invoice
            </Button>
            <Modal
                size="sm"
                open={open}
                title="Edit invoice"
                onClose={() => setOpen(false)}
            >
                <div style={{ overflow: 'hidden' }}>
                    <DateInput label="Payment deadline" {...invoice} />
                </div>
            </Modal>
        </>
    );
}

export const NestedModal: Story = { render: () => <NestedExample /> };
