import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FileUpload, type FileUploadProps } from './FileUpload';

/**
 * Shows what the field handed over. The field keeps no list of its own: what
 * to do with the files, and the total across selections, is up to the app.
 */
function Demo(args: FileUploadProps) {
    const [files, setFiles] = useState<File[]>([]);
    return (
        <>
            <FileUpload
                {...args}
                onFilesSelected={(picked) =>
                    setFiles((prev) =>
                        args.multiple ? [...prev, ...picked] : picked,
                    )
                }
            />
            {files.length > 0 && (
                <ul
                    aria-label="Selected files"
                    style={{
                        margin: '12px 0 0',
                        paddingInlineStart: 20,
                        font: 'var(--tintora-font-body)',
                        color: 'var(--tintora-text-muted)',
                        overflowWrap: 'anywhere',
                    }}
                >
                    {files.map((file, i) => (
                        <li key={i}>{file.name}</li>
                    ))}
                </ul>
            )}
        </>
    );
}

const meta = {
    title: 'Components/FileUpload',
    component: FileUpload,
    tags: ['autodocs'],
    args: { label: 'Invoice' },
    render: (args) => <Demo {...args} />,
    decorators: [
        (Story) => (
            <div
                style={{
                    width: 'min(420px, 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FileUpload>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Stands in for the files a user drags: a story cannot drag from the desktop. */
const dragFiles = (files: File[]) => {
    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));
    return dataTransfer;
};
const zoneOf = (canvasElement: HTMLElement) =>
    canvasElement.querySelector('.tintora-fileupload__zone') as HTMLElement;

/** The description is the footer of the zone: the formats and the limit. */
export const Default: Story = {
    args: {
        label: 'Documents',
        multiple: true,
        accept: 'application/pdf,image/png,image/jpeg',
        maxSize: 10 * 1024 * 1024,
        description: 'PDF, PNG, JPG · Max 10 MB',
    },
};

export const SinglePdf: Story = {
    args: {
        accept: 'application/pdf,.pdf',
        maxSize: 5 * 1024 * 1024,
        description: 'One PDF, up to 5 MB.',
    },
};

/**
 * `maxFiles` is for one selection. This story adds each selection to the list
 * below; counting the total is the app's job.
 */
export const MultipleFiles: Story = {
    args: {
        label: 'Attachments',
        multiple: true,
        maxFiles: 3,
        description: 'Any files, up to 3 at a time.',
    },
};

/**
 * Three files are dropped on a PDF-only field with a 5 MB limit: a picture, an
 * empty file and a large one. Each is turned away with its reason and
 * announced by the status region. Nothing reaches `onFilesSelected`.
 */
export const Invalid: Story = {
    args: {
        accept: 'application/pdf',
        multiple: true,
        maxSize: 5 * 1024 * 1024,
        description: 'PDF only, up to 5 MB each.',
    },
    play: ({ canvasElement }) => {
        const files = [
            new File(
                ['x'],
                'scan-of-the-receipt-from-the-trip-to-lisbon-final-v2.png',
                { type: 'image/png' },
            ),
            new File([], 'empty.pdf', { type: 'application/pdf' }),
            new File([new Uint8Array(6 * 1024 * 1024)], 'contract.pdf', {
                type: 'application/pdf',
            }),
        ];
        zoneOf(canvasElement).dispatchEvent(
            new DragEvent('drop', {
                bubbles: true,
                cancelable: true,
                dataTransfer: dragFiles(files),
            }),
        );
    },
};

/** The app's own message, e.g. after a failed submit. */
export const WithError: Story = {
    args: { required: true, error: 'Attach the invoice to continue.' },
};

/** A file is being dragged over the field. The border turns solid as well as orange. */
export const DragActive: Story = {
    args: { description: 'PDF, PNG, JPG · Max 10 MB' },
    play: ({ canvasElement }) => {
        zoneOf(canvasElement).dispatchEvent(
            new DragEvent('dragenter', {
                bubbles: true,
                cancelable: true,
                dataTransfer: dragFiles([new File(['x'], 'invoice.pdf')]),
            }),
        );
    },
};

export const Disabled: Story = {
    args: { disabled: true, description: 'Uploads are closed.' },
};

/** Without the zone it is just the button. */
export const ButtonOnly: Story = {
    args: { dropzone: false, accept: 'image/*', label: 'Photo' },
};

/** Every visible text can be replaced, for another language. */
export const Localized: Story = {
    args: {
        label: 'Fatura',
        accept: '.pdf',
        description: 'Um PDF.',
        browseLabel: 'Escolher ficheiro',
        dropLabel: 'Largue o ficheiro aqui',
        orLabel: 'ou escolha no dispositivo',
        formatRejection: ({ file, reason }) =>
            `${file.name}: ${reason === 'invalid-type' ? 'só PDF' : 'não aceite'}.`,
    },
};
