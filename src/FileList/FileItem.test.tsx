import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import { FileItem, type FileItemProps, type FileStatus } from './FileItem';

const setup = (props: Partial<FileItemProps> = {}) =>
    render(<FileItem id="f1" name="invoice.pdf" {...props} />);
const button = (name: string) => screen.getByRole('button', { name });
const noButton = (name: string) =>
    expect(screen.queryByRole('button', { name })).toBeNull();
const handlers = () => ({
    onPreview: vi.fn(),
    onDownload: vi.fn(),
    onRemove: vi.fn(),
    onRetry: vi.fn(),
    onCancel: vi.fn(),
});

describe('FileItem', () => {
    describe('metadata', () => {
        it('shows the name, the size and the type taken from the extension', () => {
            setup({ sizeBytes: 248 * 1024 });
            expect(screen.getByText('invoice.pdf')).toBeInTheDocument();
            expect(screen.getByText('248 kB · PDF')).toBeInTheDocument();
        });

        it('falls back to the MIME subtype, and typeLabel wins over both', () => {
            const { unmount } = setup({
                name: 'scan',
                mimeType: 'image/png',
            });
            expect(screen.getByText('PNG')).toBeInTheDocument();
            unmount();
            setup({ name: 'scan.png', typeLabel: 'Image' });
            expect(screen.getByText('Image')).toBeInTheDocument();
        });

        it('shows the size alone when the type is unknown, and no line when both are', () => {
            const { container, unmount } = setup({
                name: 'README',
                sizeBytes: 1024,
            });
            expect(screen.getByText('1 kB')).toBeInTheDocument();
            unmount();
            const second = setup({ name: 'README' });
            expect(
                second.container.querySelector('.tintora-file-item__meta'),
            ).toBeNull();
            expect(container).toBeEmptyDOMElement();
        });

        it('gives the full name as a tooltip, since a long one is cut short', () => {
            setup({ name: 'a-very-long-name.pdf' });
            expect(screen.getByText('a-very-long-name.pdf')).toHaveAttribute(
                'title',
                'a-very-long-name.pdf',
            );
        });

        it('has a default icon hidden from assistive tech, and takes an icon slot', () => {
            const { container, unmount } = setup();
            expect(
                container.querySelector('.tintora-file-item__icon svg'),
            ).toBeInTheDocument();
            expect(
                container.querySelector('.tintora-file-item__icon'),
            ).toHaveAttribute('aria-hidden', 'true');
            unmount();
            setup({ icon: <img alt="" data-testid="thumb" /> });
            expect(screen.getByTestId('thumb')).toBeInTheDocument();
        });

        it('keeps the consumer className, and can be compact', () => {
            const { container } = setup({ className: 'custom', compact: true });
            expect(container.firstChild).toHaveClass(
                'tintora-file-item',
                'tintora-file-item--compact',
                'custom',
            );
        });
    });

    describe('status', () => {
        it.each<[FileStatus, string]>([
            ['queued', 'Queued'],
            ['processing', 'Processing'],
            ['error', 'Upload failed'],
            ['cancelled', 'Cancelled'],
        ])('shows %s as "%s"', (status, text) => {
            setup({ status });
            expect(screen.getByText(text)).toBeInTheDocument();
        });

        it('is ready by default, and then shows the metadata instead of a status', () => {
            const { container } = setup({ sizeBytes: 1024 });
            expect(container.firstChild).toHaveClass(
                'tintora-file-item--ready',
            );
            expect(screen.queryByText('Ready')).toBeNull();
        });

        it('shows an error message instead of the default text', () => {
            setup({ status: 'error', errorMessage: 'Too big for the server.' });
            const text = screen.getByText('Too big for the server.');
            expect(text).toHaveClass('tintora-file-item__status--error');
            expect(screen.queryByText('Upload failed')).toBeNull();
        });

        it('takes a status text per item, and per status for the whole language', () => {
            const { unmount } = setup({
                status: 'queued',
                statusLabel: 'Waiting for Wi-Fi',
            });
            expect(screen.getByText('Waiting for Wi-Fi')).toBeInTheDocument();
            unmount();
            setup({ status: 'queued', statusLabels: { queued: 'Na fila' } });
            expect(screen.getByText('Na fila')).toBeInTheDocument();
        });

        it('shows the progress in the status line and in a progress bar named by the file', () => {
            setup({ status: 'uploading', progress: 65 });
            expect(screen.getByText('Uploading · 65%')).toBeInTheDocument();
            const bar = screen.getByRole('progressbar', {
                name: 'invoice.pdf',
            });
            expect(bar).toHaveAttribute('aria-valuenow', '65');
            expect(bar).toHaveAttribute('aria-valuetext', 'Uploading · 65%');
        });

        it('clamps and rounds the progress', () => {
            setup({ status: 'uploading', progress: 64.6 });
            expect(screen.getByText('Uploading · 65%')).toBeInTheDocument();
        });

        it('is indeterminate when uploading without a number, and while processing', () => {
            const { unmount } = setup({ status: 'uploading' });
            expect(screen.getByRole('progressbar')).not.toHaveAttribute(
                'aria-valuenow',
            );
            expect(screen.getByText('Uploading')).toBeInTheDocument();
            unmount();
            setup({ status: 'processing' });
            expect(screen.getByRole('progressbar')).not.toHaveAttribute(
                'aria-valuenow',
            );
        });

        it.each<FileStatus>(['queued', 'ready', 'error', 'cancelled'])(
            'has no progress bar when %s',
            (status) => {
                setup({ status, progress: 40 });
                expect(screen.queryByRole('progressbar')).toBeNull();
            },
        );
    });

    describe('announcements', () => {
        const status = () => screen.getByRole('status');

        it('has a live region from the start, empty', () => {
            setup({ status: 'uploading', progress: 10 });
            expect(status()).toBeEmptyDOMElement();
        });

        it('does not announce progress ticks', () => {
            const { rerender } = setup({ status: 'uploading', progress: 10 });
            rerender(
                <FileItem
                    id="f1"
                    name="invoice.pdf"
                    status="uploading"
                    progress={50}
                />,
            );
            expect(status()).toBeEmptyDOMElement();
        });

        it('announces a change of status, with the file name', () => {
            const { rerender } = setup({ status: 'uploading', progress: 99 });
            rerender(<FileItem id="f1" name="invoice.pdf" status="ready" />);
            expect(status()).toHaveTextContent('invoice.pdf: Ready');
            rerender(
                <FileItem
                    id="f1"
                    name="invoice.pdf"
                    status="error"
                    errorMessage="Server said no."
                />,
            );
            expect(status()).toHaveTextContent('invoice.pdf: Server said no.');
        });
    });

    describe('actions', () => {
        it('shows preview, download and remove for a ready file, named after it', () => {
            setup({ ...handlers() });
            expect(button('Preview invoice.pdf')).toHaveAttribute(
                'type',
                'button',
            );
            button('Download invoice.pdf');
            button('Remove invoice.pdf');
            noButton('Retry invoice.pdf');
            noButton('Cancel invoice.pdf');
        });

        it.each<[FileStatus, string[]]>([
            ['queued', ['Cancel']],
            ['uploading', ['Cancel']],
            ['processing', ['Cancel']],
            ['ready', ['Preview', 'Download', 'Remove']],
            ['error', ['Retry', 'Remove']],
            ['cancelled', ['Retry', 'Remove']],
        ])('for %s shows only %j', (status, shown) => {
            setup({ status, ...handlers() });
            const all = ['Preview', 'Download', 'Remove', 'Retry', 'Cancel'];
            for (const action of all) {
                if (shown.includes(action)) button(`${action} invoice.pdf`);
                else noButton(`${action} invoice.pdf`);
            }
        });

        it('shows only the actions that have a callback', () => {
            setup({ onRemove: vi.fn() });
            button('Remove invoice.pdf');
            noButton('Preview invoice.pdf');
            noButton('Download invoice.pdf');
        });

        it('calls each callback once with the id of the file', async () => {
            const h = handlers();
            const { unmount } = setup({ id: 'abc', ...h });
            await userEvent.click(button('Preview invoice.pdf'));
            await userEvent.click(button('Download invoice.pdf'));
            await userEvent.click(button('Remove invoice.pdf'));
            expect(h.onPreview).toHaveBeenCalledExactlyOnceWith('abc');
            expect(h.onDownload).toHaveBeenCalledExactlyOnceWith('abc');
            expect(h.onRemove).toHaveBeenCalledExactlyOnceWith('abc');
            unmount();
            const g = handlers();
            const { unmount: again } = setup({
                id: 'abc',
                status: 'error',
                ...g,
            });
            await userEvent.click(button('Retry invoice.pdf'));
            expect(g.onRetry).toHaveBeenCalledExactlyOnceWith('abc');
            again();
            const c = handlers();
            setup({ id: 'abc', status: 'uploading', ...c });
            await userEvent.click(button('Cancel invoice.pdf'));
            expect(c.onCancel).toHaveBeenCalledExactlyOnceWith('abc');
        });

        it('does not submit a form around it', async () => {
            const onSubmit = vi.fn((e) => e.preventDefault());
            render(
                <form onSubmit={onSubmit}>
                    <FileItem id="f1" name="invoice.pdf" onRemove={vi.fn()} />
                </form>,
            );
            await userEvent.click(button('Remove invoice.pdf'));
            expect(onSubmit).not.toHaveBeenCalled();
        });

        it('disables every action', () => {
            setup({ disabled: true, ...handlers() });
            for (const name of [
                'Preview invoice.pdf',
                'Download invoice.pdf',
                'Remove invoice.pdf',
            ])
                expect(button(name)).toBeDisabled();
        });

        it('takes the action names from formatActionLabel, so they can be translated', () => {
            setup({
                onRemove: vi.fn(),
                formatActionLabel: (action, name) => `${name} — ${action}`,
            });
            button('invoice.pdf — remove');
        });

        it('has a slot for more actions', () => {
            setup({ actions: <button type="button">Share</button> });
            button('Share');
        });
    });

    describe('accessibility', () => {
        it.each<FileStatus>([
            'queued',
            'uploading',
            'processing',
            'ready',
            'error',
            'cancelled',
        ])('has no violations when %s', async (status) => {
            const { container } = setup({
                status,
                progress: 30,
                sizeBytes: 2048,
                ...handlers(),
            });
            await expectNoA11yViolations(container);
        });
    });
});
