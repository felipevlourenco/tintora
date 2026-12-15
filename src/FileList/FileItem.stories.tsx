import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileItem } from './FileItem';

const noop = () => {};

const meta = {
    title: 'Components/FileItem',
    component: FileItem,
    tags: ['autodocs'],
    args: {
        id: 'f1',
        name: 'invoice.pdf',
        onPreview: noop,
        onDownload: noop,
        onRemove: noop,
        onRetry: noop,
        onCancel: noop,
    },
    decorators: [
        (Story) => (
            <div style={{ width: 'min(520px, 100%)' }}>
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FileItem>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Size and type sit under the name; the actions are the ones that fit a finished file. */
export const Ready: Story = { args: { sizeBytes: 248 * 1024 } };

/**
 * `progress` is yours to update. The bar is named by the file and its value
 * text carries the percentage; a screen reader is told when the status
 * changes, not on every tick.
 */
export const Uploading: Story = {
    args: { name: 'document.pdf', status: 'uploading', progress: 65 },
};

export const Queued: Story = {
    args: { name: 'photo.jpg', status: 'queued' },
};

/** The server has the file and is working on it: no number to show. */
export const Processing: Story = {
    args: { name: 'scan.pdf', status: 'processing' },
};

export const Failed: Story = {
    args: { name: 'receipt.pdf', status: 'error' },
};

export const FailedWithMessage: Story = {
    args: {
        name: 'receipt.pdf',
        status: 'error',
        errorMessage: 'The file is larger than 10 MB.',
    },
};

export const Cancelled: Story = {
    args: { name: 'receipt.pdf', status: 'cancelled' },
};

/** Cut short with an ellipsis; the full name is the tooltip and the accessible name. */
export const LongName: Story = {
    args: {
        name: 'scan-of-the-receipt-from-the-trip-to-lisbon-in-september-final-v2.pdf',
        sizeBytes: 1_800_000,
    },
};

/** Without callbacks the row is information only. */
export const NoActions: Story = {
    args: {
        sizeBytes: 248 * 1024,
        onPreview: undefined,
        onDownload: undefined,
        onRemove: undefined,
    },
};

/** `icon` takes a thumbnail, or any node. */
export const Thumbnail: Story = {
    args: {
        name: 'holiday.jpg',
        sizeBytes: 3_400_000,
        icon: (
            <span
                style={{
                    display: 'block',
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    background:
                        'linear-gradient(135deg, var(--tintora-color-accent), var(--tintora-color-planned))',
                }}
            />
        ),
    },
};

export const Disabled: Story = {
    args: { sizeBytes: 248 * 1024, disabled: true },
};

export const Compact: Story = {
    args: { sizeBytes: 248 * 1024, compact: true },
};

/** On a phone the actions keep their size and the name gives way. */
export const Narrow: Story = {
    args: {
        name: 'scan-of-the-receipt-from-the-trip-to-lisbon.pdf',
        sizeBytes: 248 * 1024,
    },
    decorators: [
        (Story) => (
            <div style={{ width: 280 }}>
                <Story />
            </div>
        ),
    ],
};
