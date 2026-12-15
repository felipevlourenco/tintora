'use client';

import { useId, type ReactNode } from 'react';
import { clsx } from '../utils/clsx';
import {
    FileItem,
    type FileItemData,
    type FileItemLabels,
    type FileItemProps,
} from './FileItem';
import './FileList.css';

export interface FileListProps extends FileItemLabels {
    /**
     * The rows, in the order to show. The list neither sorts nor drops them:
     * to remove one, take it out of this array in `onRemove`.
     */
    files: FileItemData[];
    /** Shown instead of the list when `files` is empty, e.g. an `EmptyState`. */
    empty?: ReactNode;
    /** A title above the list. It also names the list. */
    heading?: ReactNode;
    /** @default 3 */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Names the list when there is no `heading`. */
    'aria-label'?: string;
    /** Tighter rows. */
    compact?: boolean;
    /** Disables the actions of every row. */
    disabled?: boolean;
    onPreview?: FileItemProps['onPreview'];
    onDownload?: FileItemProps['onDownload'];
    onRemove?: FileItemProps['onRemove'];
    onRetry?: FileItemProps['onRetry'];
    onCancel?: FileItemProps['onCancel'];
    className?: string;
}

/**
 * A list of `FileItem`s. Each action calls back with the `id` of its file;
 * the parent confirms, saves and updates `files`.
 */
export function FileList({
    files,
    empty,
    heading,
    headingLevel = 3,
    'aria-label': ariaLabel,
    compact,
    className,
    ...rest
}: FileListProps) {
    const headingId = useId();
    const Heading = `h${headingLevel}` as
        'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    const hasFiles = files.length > 0;
    if (!hasFiles && !heading && !empty) return null;

    return (
        <div
            className={clsx(
                'tintora-file-list',
                compact && 'tintora-file-list--compact',
                className,
            )}
        >
            {heading && (
                <Heading id={headingId} className="tintora-file-list__heading">
                    {heading}
                </Heading>
            )}
            {hasFiles ? (
                // Safari drops the list role once the bullets are gone; this puts it back.
                // eslint-disable-next-line jsx-a11y/no-redundant-roles
                <ul
                    role="list"
                    className="tintora-file-list__items"
                    aria-labelledby={heading ? headingId : undefined}
                    aria-label={heading ? undefined : ariaLabel}
                >
                    {files.map((file) => (
                        <li key={file.id} className="tintora-file-list__item">
                            <FileItem {...rest} {...file} compact={compact} />
                        </li>
                    ))}
                </ul>
            ) : (
                empty
            )}
        </div>
    );
}
