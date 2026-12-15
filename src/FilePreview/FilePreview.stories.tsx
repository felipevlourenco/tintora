import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import {
    FilePreview,
    FilePreviewBody,
    type FilePreviewProps,
} from './FilePreview';

// The trigger owns `open`; the preview is controlled.
function Demo({
    label = 'Preview invoice.pdf',
    ...props
}: Omit<FilePreviewProps, 'open' | 'onClose'> & { label?: string }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant="secondary" onClick={() => setOpen(true)}>
                {label}
            </Button>
            <FilePreview
                {...props}
                open={open}
                onClose={() => setOpen(false)}
            />
        </>
    );
}

const download = (
    <Button variant="secondary" size="small">
        Download
    </Button>
);

/** A stand-in for a document: paper-coloured pages of grey bars. */
function Pages({ count, scale = 1 }: { count: number; scale?: number }) {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 16,
                padding: 16,
            }}
        >
            {Array.from({ length: count }, (_, page) => (
                <div
                    key={page}
                    role="img"
                    aria-label={`Page ${page + 1}`}
                    style={{
                        boxSizing: 'border-box',
                        flex: 'none',
                        width: `${scale * 100}%`,
                        maxWidth: 640 * scale,
                        aspectRatio: '1 / 1.3',
                        padding: '8%',
                        borderRadius: 4,
                        background: 'var(--tintora-surface-card)',
                        boxShadow: 'var(--tintora-shadow-card)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3%',
                    }}
                >
                    <span
                        style={{
                            width: '45%',
                            height: '5%',
                            background: 'var(--tintora-color-ink)',
                            borderRadius: 2,
                        }}
                    />
                    {[90, 100, 96, 70, 100, 88, 94, 60].map((width, i) => (
                        <span
                            key={i}
                            style={{
                                width: `${width}%`,
                                height: '2.4%',
                                background: 'var(--tintora-chip-bg-hover)',
                                borderRadius: 2,
                            }}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}

const zoomIcon = (plus: boolean) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
    >
        <path d={plus ? 'M12 5v14M5 12h14' : 'M5 12h14'} />
    </svg>
);

/** The zoom lives in the story, not in Tintora: it passes controls as `toolbar`. */
function ZoomablePages({ count }: { count: number }) {
    const [zoom, setZoom] = useState(1);
    return (
        <Demo
            meta="248 kB · PDF"
            actions={download}
            toolbar={
                <>
                    <IconButton
                        variant="nav"
                        aria-label="Zoom out"
                        icon={zoomIcon(false)}
                        disabled={zoom <= 0.5}
                        onClick={() => setZoom((z) => z - 0.25)}
                    />
                    <span style={{ font: 'var(--tintora-font-label)' }}>
                        {Math.round(zoom * 100)}%
                    </span>
                    <IconButton
                        variant="nav"
                        aria-label="Zoom in"
                        icon={zoomIcon(true)}
                        disabled={zoom >= 1.5}
                        onClick={() => setZoom((z) => z + 0.25)}
                    />
                </>
            }
            title="invoice.pdf"
        >
            <Pages count={count} scale={zoom} />
        </Demo>
    );
}

const meta = {
    title: 'Components/FilePreview',
    component: FilePreview,
    tags: ['autodocs'],
    args: { open: false, onClose: () => {}, title: 'invoice.pdf' },
    argTypes: {
        open: { table: { disable: true } },
        onClose: { table: { disable: true } },
        children: { table: { disable: true } },
        toolbar: { table: { disable: true } },
        actions: { table: { disable: true } },
        empty: { table: { disable: true } },
    },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof FilePreview>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A document is `children`; the zoom buttons are the `toolbar`, Download an `actions` item. */
export const MockDocument: Story = {
    render: () => <ZoomablePages count={3} />,
};

/** Any element will do: here an `<img>`, centred by the story. */
export const Image: Story = {
    render: () => (
        <Demo
            label="Preview holiday.svg"
            title="holiday.svg"
            meta="3.4 MB · SVG"
            actions={download}
        >
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: 16,
                }}
            >
                <img
                    alt="A sun over two hills"
                    style={{
                        maxWidth: '100%',
                        height: 'auto',
                        borderRadius: 8,
                    }}
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(
                        '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640"><rect width="960" height="640" fill="#f2698c"/><circle cx="760" cy="150" r="80" fill="#ee6b25"/><path d="M0 640V420Q240 260 480 420T960 380V640z" fill="#2f4fc4"/><path d="M0 640V500Q300 380 600 500T960 480V640z" fill="#1f7a38"/></svg>',
                    )}`}
                />
            </div>
        </Demo>
    ),
};

export const Loading: Story = {
    render: () => (
        <Demo
            label="Preview (loading)"
            title="invoice.pdf"
            loading
            actions={download}
        />
    ),
};

/** The error replaces the content; retry and the Download fallback stay within reach. */
export const Failed: Story = {
    render: () => (
        <Demo
            label="Preview (failed)"
            title="invoice.pdf"
            error="We couldn't load this file."
            onRetry={() => {}}
            actions={download}
        />
    ),
};

export const NothingToShow: Story = {
    render: () => (
        <Demo
            label="Preview (no preview)"
            title="archive.zip"
            meta="12 MB · ZIP"
            actions={download}
            empty={
                <p style={{ margin: 0 }}>This kind of file has no preview.</p>
            }
        />
    ),
};

/** Forty pages: the title, close button and toolbar stay put while the content scrolls. */
export const LargeScrollable: Story = {
    render: () => <ZoomablePages count={40} />,
};

export const LongFilename: Story = {
    render: () => (
        <Demo
            label="Preview (long name)"
            title="scan-of-the-receipt-from-the-trip-to-lisbon-in-september-final-v2-signed.pdf"
            meta="1.8 MB · PDF"
            actions={download}
        >
            <Pages count={2} />
        </Demo>
    ),
};

/** On a phone it goes edge to edge, clear of the notch and home bar. Open it with the button. */
export const Mobile: Story = {
    globals: { viewport: { value: 'mobile1', isRotated: false } },
    render: () => <ZoomablePages count={4} />,
};

/** `FilePreviewBody` alone, in a box with a height, for a page instead of a dialog. */
export const Inline: Story = {
    parameters: { layout: 'padded' },
    render: () => (
        <div style={{ height: 420, display: 'flex', maxWidth: 640 }}>
            <FilePreviewBody actions={download} previewLabel="Invoice preview">
                <Pages count={3} />
            </FilePreviewBody>
        </div>
    ),
};
