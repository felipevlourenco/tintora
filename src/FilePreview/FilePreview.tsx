'use client';

import { Children, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { EmptyState } from '../EmptyState/EmptyState';
import { Modal } from '../Modal/Modal';
import { Spinner } from '../Spinner/Spinner';
import { clsx } from '../utils/clsx';
import './FilePreview.css';

export interface FilePreviewBodyProps {
    /** Controls for the preview itself, at the start of the bar: zoom, page, rotate. */
    toolbar?: ReactNode;
    /** Actions on the file, at the end of the bar: download, print, open. Kept while loading and after a failure. */
    actions?: ReactNode;
    /** Shows a spinner and holds `children` back. */
    loading?: boolean;
    /** Shows this message, with retry, and holds `children` back. Wins over `loading`. */
    error?: ReactNode;
    /** Adds a retry button to the error. */
    onRetry?: () => void;
    /** @default 'Retry' */
    retryLabel?: string;
    /** @default 'Loading preview' */
    loadingLabel?: string;
    /** Shown when there are no `children` and no error or loading. */
    empty?: ReactNode;
    /** Names the scrollable region. @default 'File preview' */
    previewLabel?: string;
    /** The preview, drawn by the consumer. */
    children?: ReactNode;
    className?: string;
}

const AlertIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8v5M12 16.5h.01" />
    </svg>
);

/**
 * The inside of a preview, without the dialog: a bar for the consumer's
 * controls over a region that scrolls and shows the content, a spinner, an
 * error or an empty slot. Use it on a page; `FilePreview` puts it in a dialog.
 * It fills the height of its parent, so give the parent a height.
 */
export function FilePreviewBody({
    toolbar,
    actions,
    loading,
    error,
    onRetry,
    retryLabel = 'Retry',
    loadingLabel = 'Loading preview',
    empty,
    previewLabel = 'File preview',
    children,
    className,
}: FilePreviewBodyProps) {
    const hasContent = Children.toArray(children).length > 0;
    const busy = !error && !!loading;

    return (
        <div className={clsx('tintora-file-preview__main', className)}>
            {(toolbar || actions) && (
                <div className="tintora-file-preview__toolbar">
                    <div className="tintora-file-preview__tools">{toolbar}</div>
                    <div className="tintora-file-preview__actions">
                        {actions}
                    </div>
                </div>
            )}
            {/* A region that scrolls must take the keyboard, or its content
                is out of reach without a mouse. */}
            <div
                role="region"
                aria-label={previewLabel}
                aria-busy={busy}
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                className="tintora-file-preview__body"
            >
                {error ? (
                    <div role="alert" className="tintora-file-preview__state">
                        <EmptyState
                            icon={AlertIcon}
                            title={error}
                            headingLevel={3}
                            action={
                                onRetry && (
                                    <Button
                                        variant="secondary"
                                        onClick={onRetry}
                                    >
                                        {retryLabel}
                                    </Button>
                                )
                            }
                        />
                    </div>
                ) : loading ? (
                    <div
                        role="status"
                        className="tintora-file-preview__state tintora-file-preview__loading"
                    >
                        <span aria-hidden="true">
                            <Spinner size="large" />
                        </span>
                        {loadingLabel}
                    </div>
                ) : hasContent ? (
                    children
                ) : (
                    empty && (
                        <div className="tintora-file-preview__state">
                            {empty}
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

export interface FilePreviewProps extends FilePreviewBodyProps {
    open: boolean;
    /** Called on Esc, the close button and a scrim click. */
    onClose: () => void;
    /** The file name. It names the dialog. */
    title: ReactNode;
    /** A line under the title: size, type, date. */
    meta?: ReactNode;
    /** The close button's accessible name. @default 'Close' */
    closeLabel?: string;
}

/**
 * A full-viewport `Modal` for looking at a file. Tintora draws no file: the
 * consumer passes the preview as `children` (an `<img>`, an `<iframe>`, a PDF
 * viewer) and owns everything about it: fetching, signed URLs, object URLs,
 * sandboxing untrusted content and cleaning up. `children` are built when the
 * dialog opens and thrown away when it closes, so nothing heavy sits in the
 * page while it is shut. Focus, Esc and focus restoration are the Modal's.
 */
export function FilePreview({
    open,
    onClose,
    title,
    meta,
    closeLabel,
    className,
    ...body
}: FilePreviewProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={meta}
            closeLabel={closeLabel}
            size="full"
            className={clsx('tintora-file-preview', className)}
        >
            {open && <FilePreviewBody {...body} />}
        </Modal>
    );
}
