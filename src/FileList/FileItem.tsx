'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { ProgressBar } from '../ProgressBar/ProgressBar';
import { clsx } from '../utils/clsx';
import { formatBytes } from '../utils/formatBytes';
import {
    CloseIcon,
    DownloadIcon,
    EyeIcon,
    FileGlyph,
    RetryIcon,
    TrashIcon,
} from './FileIcons';
import './FileList.css';

export type FileStatus =
    'queued' | 'uploading' | 'processing' | 'ready' | 'error' | 'cancelled';

export type FileAction = 'preview' | 'download' | 'remove' | 'retry' | 'cancel';

/** What a row shows about one file. It needs no browser `File` and no URL. */
export interface FileItemData {
    /** Stable: it keys the row and is what the callbacks get back. */
    id: string;
    /** The full name. A long one is cut short on screen, with a tooltip. */
    name: string;
    sizeBytes?: number;
    /** Used for the type shown when the name has no extension. */
    mimeType?: string;
    /** The type as shown, e.g. "PDF". Replaces the one taken from the name. */
    typeLabel?: string;
    /** A thumbnail or another icon, in place of the file glyph. */
    icon?: ReactNode;
    /** @default 'ready' */
    status?: FileStatus;
    /**
     * 0-100, with `uploading`. Without it, an upload shows an indeterminate
     * bar, as `processing` does.
     */
    progress?: number;
    /** Replaces the text of the status for this file. */
    statusLabel?: string;
    /** Shown instead of the default text when the status is `error`. */
    errorMessage?: string;
    /** More actions, after the built-in ones. Mind the tab order. */
    actions?: ReactNode;
}

/** The English defaults, replaceable for another language. */
export interface FileItemLabels {
    /** Text per status. Defaults: Queued, Uploading, Processing, Ready, Upload failed, Cancelled. */
    statusLabels?: Partial<Record<FileStatus, string>>;
    /**
     * The accessible name of an action button, which should name the file.
     * @default (action, name) => `Remove ${name}`
     */
    formatActionLabel?: (action: FileAction, name: string) => string;
}

export interface FileItemProps extends FileItemData, FileItemLabels {
    /** A button appears for each action that applies to the status and has a callback. */
    onPreview?: (id: string) => void;
    onDownload?: (id: string) => void;
    onRemove?: (id: string) => void;
    onRetry?: (id: string) => void;
    onCancel?: (id: string) => void;
    /** Disables every action, e.g. while the parent saves. */
    disabled?: boolean;
    compact?: boolean;
    className?: string;
}

const STATUS_TEXT: Record<FileStatus, string> = {
    queued: 'Queued',
    uploading: 'Uploading',
    processing: 'Processing',
    ready: 'Ready',
    error: 'Upload failed',
    cancelled: 'Cancelled',
};

const ACTION_TEXT: Record<FileAction, string> = {
    preview: 'Preview',
    download: 'Download',
    remove: 'Remove',
    retry: 'Retry',
    cancel: 'Cancel',
};

const defaultActionLabel = (action: FileAction, name: string) =>
    `${ACTION_TEXT[action]} ${name}`;

const ACTION_ICON: Record<FileAction, ReactNode> = {
    preview: EyeIcon,
    download: DownloadIcon,
    remove: TrashIcon,
    retry: RetryIcon,
    cancel: CloseIcon,
};

// Which actions make sense in which state, in the order they are drawn.
const ACTIONS_FOR: Record<FileStatus, FileAction[]> = {
    queued: ['cancel'],
    uploading: ['cancel'],
    processing: ['cancel'],
    ready: ['preview', 'download', 'remove'],
    error: ['retry', 'remove'],
    cancelled: ['retry', 'remove'],
};

const typeOf = ({ name, mimeType, typeLabel }: FileItemData) => {
    if (typeLabel) return typeLabel;
    const ext = /\.([a-z0-9]{1,8})$/i.exec(name)?.[1];
    const subtype = mimeType?.split('/')[1]?.split(/[+;]/)[0];
    return (ext ?? subtype)?.toUpperCase();
};

/**
 * One file: icon, name, size and type, its upload status and the actions that
 * fit it. It is controlled: the parent owns the status and the progress, does
 * the work and updates the row. It makes no request.
 */
export function FileItem(props: FileItemProps) {
    const {
        id,
        name,
        sizeBytes,
        icon,
        status = 'ready',
        progress,
        statusLabel,
        errorMessage,
        actions,
        statusLabels,
        formatActionLabel = defaultActionLabel,
        disabled,
        compact,
        className,
    } = props;
    const handlers: Record<FileAction, ((id: string) => void) | undefined> = {
        preview: props.onPreview,
        download: props.onDownload,
        remove: props.onRemove,
        retry: props.onRetry,
        cancel: props.onCancel,
    };

    const base =
        statusLabel ||
        (status === 'error' && errorMessage) ||
        statusLabels?.[status] ||
        STATUS_TEXT[status];
    const percent =
        status === 'uploading' && progress !== undefined
            ? Math.min(100, Math.max(0, Math.round(progress)))
            : undefined;
    const statusText = percent === undefined ? base : `${base} · ${percent}%`;
    const busy = status === 'uploading' || status === 'processing';

    const meta = [
        sizeBytes === undefined ? undefined : formatBytes(sizeBytes),
        typeOf(props),
    ]
        .filter(Boolean)
        .join(' · ');

    // Say what changed, never how far along it is. Starts empty, so a list
    // that loads is not read out; only a later change of status is.
    const [announcement, setAnnouncement] = useState('');
    const last = useRef(`${status}|${base}`);
    useEffect(() => {
        const now = `${status}|${base}`;
        if (now === last.current) return;
        last.current = now;
        setAnnouncement(`${name}: ${base}`);
    }, [status, base, name]);

    return (
        <div
            className={clsx(
                'tintora-file-item',
                `tintora-file-item--${status}`,
                compact && 'tintora-file-item--compact',
                className,
            )}
        >
            <span className="tintora-file-item__icon" aria-hidden="true">
                {icon ?? FileGlyph}
            </span>
            <div className="tintora-file-item__body">
                <span className="tintora-file-item__name" title={name}>
                    {name}
                </span>
                {busy && (
                    <ProgressBar
                        aria-label={name}
                        valueLabel={statusText}
                        {...(percent === undefined
                            ? { indeterminate: true as const }
                            : { progress: percent })}
                    />
                )}
                {status === 'ready' ? (
                    meta && (
                        <span className="tintora-file-item__meta">{meta}</span>
                    )
                ) : (
                    <span
                        className={clsx(
                            'tintora-file-item__status',
                            status === 'error' &&
                                'tintora-file-item__status--error',
                        )}
                    >
                        {statusText}
                    </span>
                )}
            </div>
            <div className="tintora-file-item__actions">
                {ACTIONS_FOR[status].map((action) => {
                    const onClick = handlers[action];
                    return (
                        onClick && (
                            <IconButton
                                key={action}
                                variant="nav"
                                icon={ACTION_ICON[action]}
                                aria-label={formatActionLabel(action, name)}
                                disabled={disabled}
                                onClick={() => onClick(id)}
                            />
                        )
                    );
                })}
                {actions}
            </div>
            <span role="status" className="tintora-file-item__announce">
                {announcement}
            </span>
        </div>
    );
}
