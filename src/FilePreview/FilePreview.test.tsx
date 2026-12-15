import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import {
    FilePreview,
    FilePreviewBody,
    type FilePreviewProps,
} from './FilePreview';

const setup = (props: Partial<FilePreviewProps> = {}) => {
    const onClose = vi.fn();
    const view = render(
        <FilePreview open onClose={onClose} title="invoice.pdf" {...props}>
            <p>Page one</p>
        </FilePreview>,
    );
    return { onClose, ...view };
};
const dialog = () => screen.getByRole('dialog', { name: 'invoice.pdf' });

describe('FilePreview', () => {
    describe('dialog', () => {
        it('is a Modal named by the file name, described by the metadata', () => {
            setup({ meta: '248 kB · PDF' });
            expect(dialog()).toHaveAccessibleDescription('248 kB · PDF');
            expect(dialog()).toHaveClass(
                'tintora-modal',
                'tintora-file-preview',
            );
        });

        it('fills the viewport: the largest Modal size', () => {
            setup();
            expect(dialog()).toHaveClass('tintora-modal--full');
        });

        it('keeps the consumer className', () => {
            setup({ className: 'custom' });
            expect(dialog()).toHaveClass('custom');
        });

        it('is hidden while closed and opens when `open` flips', () => {
            const onClose = vi.fn();
            const { rerender } = render(
                <FilePreview
                    open={false}
                    onClose={onClose}
                    title="invoice.pdf"
                />,
            );
            expect(screen.queryByRole('dialog')).toBeNull();
            rerender(
                <FilePreview open onClose={onClose} title="invoice.pdf" />,
            );
            expect(dialog()).toBeInTheDocument();
        });
    });

    describe('closing', () => {
        it('calls onClose from the close button, named by closeLabel', async () => {
            const { onClose } = setup({ closeLabel: 'Fechar' });
            await userEvent.click(
                screen.getByRole('button', { name: 'Fechar' }),
            );
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('asks to close on Escape and stays open until the parent says so', () => {
            const { onClose } = setup();
            const notPrevented = fireEvent(
                dialog(),
                new Event('cancel', { bubbles: false, cancelable: true }),
            );
            expect(notPrevented).toBe(false);
            expect(onClose).toHaveBeenCalledTimes(1);
            expect(dialog()).toHaveAttribute('open');
        });
    });

    describe('content lifecycle', () => {
        const mounted = vi.fn();
        const unmounted = vi.fn();
        function Probe() {
            useEffect(() => {
                mounted();
                return unmounted;
            }, []);
            return <p>Expensive</p>;
        }

        it('builds the content when it opens and throws it away when it closes', () => {
            mounted.mockClear();
            unmounted.mockClear();
            const onClose = vi.fn();
            const view = (open: boolean) => (
                <FilePreview open={open} onClose={onClose} title="invoice.pdf">
                    <Probe />
                </FilePreview>
            );
            const { rerender } = render(view(false));
            expect(screen.queryByText('Expensive')).toBeNull();
            expect(mounted).not.toHaveBeenCalled();
            rerender(view(true));
            expect(screen.getByText('Expensive')).toBeInTheDocument();
            expect(mounted).toHaveBeenCalledTimes(1);
            rerender(view(false));
            expect(screen.queryByText('Expensive')).toBeNull();
            expect(unmounted).toHaveBeenCalledTimes(1);
            rerender(view(true));
            expect(mounted).toHaveBeenCalledTimes(2);
        });
    });

    describe('toolbar', () => {
        it('shows the toolbar and the actions, and they work', async () => {
            const onZoom = vi.fn();
            const onDownload = vi.fn();
            setup({
                toolbar: (
                    <button type="button" onClick={onZoom}>
                        Zoom in
                    </button>
                ),
                actions: (
                    <button type="button" onClick={onDownload}>
                        Download
                    </button>
                ),
            });
            await userEvent.click(
                screen.getByRole('button', { name: 'Zoom in' }),
            );
            await userEvent.click(
                screen.getByRole('button', { name: 'Download' }),
            );
            expect(onZoom).toHaveBeenCalledTimes(1);
            expect(onDownload).toHaveBeenCalledTimes(1);
        });

        it('draws no toolbar row when there is neither', () => {
            setup();
            expect(
                dialog().querySelector('.tintora-file-preview__toolbar'),
            ).toBeNull();
        });

        it('keeps the actions while loading and after a failure, so a download still works', () => {
            const actions = <button type="button">Download</button>;
            const { rerender, onClose } = setup({ actions, loading: true });
            expect(
                screen.getByRole('button', { name: 'Download' }),
            ).toBeInTheDocument();
            rerender(
                <FilePreview
                    open
                    onClose={onClose}
                    title="invoice.pdf"
                    actions={actions}
                    error="Could not load"
                />,
            );
            expect(
                screen.getByRole('button', { name: 'Download' }),
            ).toBeInTheDocument();
        });
    });
});

describe('FilePreviewBody', () => {
    const body = (
        props: Partial<React.ComponentProps<typeof FilePreviewBody>> = {},
    ) =>
        render(
            <FilePreviewBody {...props}>
                <p>Page one</p>
            </FilePreviewBody>,
        );
    const region = () => screen.getByRole('region', { name: 'File preview' });

    it('shows the content in a labelled region that the keyboard can scroll', () => {
        body();
        expect(region()).toHaveAttribute('tabindex', '0');
        expect(region()).toContainElement(screen.getByText('Page one'));
        expect(region()).toHaveAttribute('aria-busy', 'false');
    });

    it('takes the region name from previewLabel', () => {
        body({ previewLabel: 'Pré-visualização' });
        screen.getByRole('region', { name: 'Pré-visualização' });
    });

    it('works on its own, with no dialog around it', () => {
        body();
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    describe('loading', () => {
        it('announces the label, marks the region busy and holds the content back', () => {
            body({ loading: true });
            expect(screen.getByRole('status')).toHaveTextContent(
                'Loading preview',
            );
            expect(region()).toHaveAttribute('aria-busy', 'true');
            expect(screen.queryByText('Page one')).toBeNull();
        });

        it('takes the text from loadingLabel', () => {
            body({ loading: true, loadingLabel: 'A carregar' });
            expect(screen.getByRole('status')).toHaveTextContent('A carregar');
        });
    });

    describe('error', () => {
        it('shows the message as an alert, with retry, and holds the content back', async () => {
            const onRetry = vi.fn();
            body({ error: 'Could not load the file.', onRetry });
            expect(screen.getByRole('alert')).toHaveTextContent(
                'Could not load the file.',
            );
            expect(screen.queryByText('Page one')).toBeNull();
            await userEvent.click(
                screen.getByRole('button', { name: 'Retry' }),
            );
            expect(onRetry).toHaveBeenCalledTimes(1);
        });

        it('offers no retry without a callback, and takes the label from retryLabel', () => {
            const { unmount } = body({ error: 'Failed' });
            expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
            unmount();
            body({
                error: 'Failed',
                onRetry: vi.fn(),
                retryLabel: 'Tentar de novo',
            });
            screen.getByRole('button', { name: 'Tentar de novo' });
        });

        it('wins over loading', () => {
            body({ error: 'Failed', loading: true });
            expect(screen.getByRole('alert')).toBeInTheDocument();
            expect(screen.queryByRole('status')).toBeNull();
        });
    });

    describe('empty', () => {
        it('shows the empty slot when there is nothing to preview', () => {
            render(<FilePreviewBody empty={<p>No preview available</p>} />);
            expect(
                screen.getByText('No preview available'),
            ).toBeInTheDocument();
        });

        it('shows the content, not the slot, when there is content', () => {
            body({ empty: <p>No preview available</p> });
            expect(screen.queryByText('No preview available')).toBeNull();
        });
    });

    it('makes no request and no object URL', () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal('fetch', fetchSpy);
        URL.createObjectURL = vi.fn();
        body({ loading: true });
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(URL.createObjectURL).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});

describe('accessibility', () => {
    it.each([
        ['ready', {}],
        ['loading', { loading: true }],
        ['failed', { error: 'Could not load', onRetry: () => {} }],
        ['empty', { empty: <p>Nothing to show</p> }],
    ] as const)('has no violations when %s', async (_name, props) => {
        const { container } = render(
            <FilePreview
                open
                onClose={() => {}}
                title="invoice.pdf"
                meta="248 kB · PDF"
                toolbar={<button type="button">Zoom in</button>}
                actions={<button type="button">Download</button>}
                {...props}
            >
                {Object.keys(props).length === 0 && <p>Page one</p>}
            </FilePreview>,
        );
        await expectNoA11yViolations(container);
    });
});
