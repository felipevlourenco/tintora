import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FileList } from '../FileList/FileList';
import { Popover } from '../Popover/Popover';
import { Table } from '../Table/Table';
import { Tooltip } from '../Tooltip/Tooltip';
import { AttachmentIndicator } from './AttachmentIndicator';

const meta = {
    title: 'Components/AttachmentIndicator',
    component: AttachmentIndicator,
    tags: ['autodocs'],
    args: { count: 3 },
    argTypes: { icon: { table: { disable: true } } },
} satisfies Meta<typeof AttachmentIndicator>;
export default meta;

type Story = StoryObj<typeof meta>;

/** With no `onClick` it is a plain image with a name: a read-only count. */
export const Static: Story = {};

/** `onClick` makes it a native `type="button"` button, 44px to touch. */
export const Interactive: Story = { args: { onClick: () => {} } };

export const One: Story = { args: { count: 1, onClick: () => {} } };

/** Zero draws nothing, so a row without attachments has no empty icon. */
export const Zero: Story = {
    args: { count: 0 },
    render: (args) => (
        <p style={{ margin: 0, font: 'var(--tintora-font-body)' }}>
            Nothing between the brackets: [<AttachmentIndicator {...args} />]
        </p>
    ),
};

/** `showEmpty` draws the icon alone for zero: the place to add the first one. */
export const EmptyToAdd: Story = {
    args: {
        count: 0,
        showEmpty: true,
        onClick: () => {},
        label: 'Add an attachment',
    },
};

/** It reads "99+"; the accessible name says 250. */
export const LargeCount: Story = { args: { count: 250, onClick: () => {} } };

export const Disabled: Story = {
    args: { onClick: () => {}, disabled: true },
};

/** Medium is the default chip; small fits a table row. Static takes both. */
export const Sizes: Story = {
    render: (args) => (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <AttachmentIndicator {...args} size="medium" onClick={() => {}} />
            <AttachmentIndicator {...args} size="small" onClick={() => {}} />
            <AttachmentIndicator {...args} size="medium" />
            <AttachmentIndicator {...args} size="small" />
        </div>
    ),
};

/** `outline` is the default; `ghost` and `secondary` drop the border. */
export const Variants: Story = {
    render: (args) => (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            {(['outline', 'ghost', 'secondary'] as const).map((variant) => (
                <AttachmentIndicator
                    key={variant}
                    {...args}
                    variant={variant}
                    onClick={() => {}}
                />
            ))}
        </div>
    ),
};

/** The label takes a function of the count, for plurals in other languages. */
export const Localized: Story = {
    args: {
        count: 5,
        onClick: () => {},
        label: (n) => `${n} ${n === 1 ? 'anexo' : 'anexos'}`,
    },
};

/** In a compact table: no row grows, and the empty ones show nothing. */
export const InTable: Story = {
    decorators: [
        (Story) => (
            <div style={{ width: 'min(520px, 100%)' }}>
                <Story />
            </div>
        ),
    ],
    render: () => (
        <Table caption="Invoices" density="compact">
            <thead>
                <tr>
                    <th scope="col">Invoice</th>
                    <th scope="col">Supplier</th>
                    <th scope="col">Files</th>
                </tr>
            </thead>
            <tbody>
                {[
                    ['INV-1042', 'Northwind', 2],
                    ['INV-1043', 'Contoso', 0],
                    ['INV-1044', 'Fabrikam', 1],
                    ['INV-1045', 'Adventure Works', 120],
                ].map(([id, name, count]) => (
                    <tr key={id}>
                        <th scope="row">{id}</th>
                        <td>{name}</td>
                        <td>
                            <AttachmentIndicator
                                count={count as number}
                                size="small"
                                onClick={() => {}}
                            />
                        </td>
                    </tr>
                ))}
            </tbody>
        </Table>
    ),
};

/** Hover and focus say the count; click opens the consumer's panel. */
export const WithTooltip: Story = {
    render: (args) => (
        <Tooltip content="Open the attachments">
            <AttachmentIndicator {...args} onClick={() => {}} />
        </Tooltip>
    ),
};

/**
 * A controlled `Popover` with the indicator as its trigger: the Popover adds
 * `aria-expanded` and `aria-controls` and returns focus on close. What is
 * inside, and how it is loaded, is the app's.
 */
export const WithPopover: Story = {
    parameters: { layout: 'centered' },
    render: (args) => {
        const [open, setOpen] = useState(false);
        return (
            <Popover
                open={open}
                onOpenChange={setOpen}
                title="Attachments"
                trigger={
                    <AttachmentIndicator
                        {...args}
                        count={3}
                        onClick={() => {}}
                    />
                }
            >
                <FileList
                    compact
                    aria-label="Attachments"
                    files={[
                        { id: 'a', name: 'invoice.pdf', sizeBytes: 248 * 1024 },
                        { id: 'b', name: 'receipt.pdf', sizeBytes: 90 * 1024 },
                        { id: 'c', name: 'contract.pdf', sizeBytes: 1_800_000 },
                    ]}
                />
            </Popover>
        );
    },
};
