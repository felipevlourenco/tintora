import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { EmptyState } from '../EmptyState/EmptyState';
import type { FileItemData } from './FileItem';
import { FileList, type FileListProps } from './FileList';

const mixed: FileItemData[] = [
    { id: 'a', name: 'invoice.pdf', sizeBytes: 248 * 1024 },
    { id: 'b', name: 'document.pdf', status: 'uploading', progress: 65 },
    { id: 'c', name: 'receipt.pdf', status: 'error' },
    { id: 'd', name: 'scan.pdf', status: 'processing' },
    { id: 'e', name: 'photo.jpg', status: 'queued' },
    { id: 'f', name: 'old-draft.pdf', status: 'cancelled' },
];

const meta = {
    title: 'Components/FileList',
    component: FileList,
    tags: ['autodocs'],
    args: { files: mixed, 'aria-label': 'Attachments' },
    decorators: [
        (Story) => (
            <div style={{ width: 'min(520px, 100%)' }}>
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FileList>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The list keeps no state. Here the story plays the parent: it removes a row
 * on `onRemove`, restarts it on `onRetry` and marks it cancelled on
 * `onCancel`. A real app would confirm and call its server first.
 */
function Interactive(args: FileListProps) {
    const [files, setFiles] = useState(args.files);
    const update = (id: string, patch: Partial<FileItemData>) =>
        setFiles((all) =>
            all.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        );
    return (
        <FileList
            {...args}
            files={files}
            onPreview={() => {}}
            onDownload={() => {}}
            onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
            onRetry={(id) => update(id, { status: 'uploading', progress: 0 })}
            onCancel={(id) => update(id, { status: 'cancelled' })}
        />
    );
}

/** Every state at once, with working buttons. */
export const Mixed: Story = {
    args: { heading: 'Attachments' },
    render: (args) => <Interactive {...args} />,
};

export const Compact: Story = {
    args: { compact: true, heading: 'Attachments' },
    render: (args) => <Interactive {...args} />,
};

export const NoActions: Story = {
    args: { files: mixed.slice(0, 1).concat(mixed.slice(2, 3)) },
};

export const LongNames: Story = {
    args: {
        files: [
            {
                id: 'a',
                name: 'scan-of-the-receipt-from-the-trip-to-lisbon-in-september-final-v2.pdf',
                sizeBytes: 1_800_000,
            },
            {
                id: 'b',
                name: 'a-name-with-no-spaces-or-dashes-at-all-just-one-very-long-word-indeed.png',
                status: 'error',
                errorMessage:
                    'The server refused this file because its name is longer than allowed.',
            },
        ],
        onRemove: () => {},
        onRetry: () => {},
    },
};

/** A 280px column: the name is cut, the actions stay. */
export const Narrow: Story = {
    args: { ...LongNames.args, heading: 'Attachments' },
    decorators: [
        (Story) => (
            <div style={{ width: 280 }}>
                <Story />
            </div>
        ),
    ],
};

/** Pass an `EmptyState`, or anything, as `empty`. */
export const Empty: Story = {
    args: {
        files: [],
        heading: 'Attachments',
        empty: (
            <EmptyState
                title="No files yet"
                description="Files you add will show up here."
                headingLevel={4}
            />
        ),
    },
};

export const Disabled: Story = {
    args: {
        disabled: true,
        onRemove: () => {},
        onRetry: () => {},
        onCancel: () => {},
    },
};

/** Every visible word can be replaced. */
export const Localized: Story = {
    args: {
        files: mixed.slice(0, 3),
        onRemove: () => {},
        onRetry: () => {},
        statusLabels: { error: 'Falhou', uploading: 'A enviar' },
        formatActionLabel: (action, name) =>
            `${{ remove: 'Remover', retry: 'Tentar de novo' }[action as 'remove' | 'retry'] ?? action} ${name}`,
    },
};
