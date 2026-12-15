'use client';

import {
    useId,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
} from 'react';
import { Button } from '../Button/Button';
import { RequiredMark } from '../TextField/RequiredMark';
import '../TextField/TextField.css';
import { clsx } from '../utils/clsx';
import './FileUpload.css';
import { validateFiles, type FileRejection } from './validateFiles';

export type { FileRejection, FileRejectionReason } from './validateFiles';

export interface FileUploadProps {
    /** Always visible: a file field is never unlabeled. */
    label: string;
    /**
     * Helper text, e.g. the formats and the size limit. It sits at the foot of
     * the drop zone, or under the button without one, and stays when there is
     * an `error`.
     */
    description?: string;
    /** Shown under the field, and marks it invalid. */
    error?: string;
    /**
     * The native `accept` list: extensions (`.pdf`), MIME types
     * (`application/pdf`) and wildcards (`image/*`). Passed to the picker,
     * and applied to dropped files too. Advisory: a browser can report no type
     * for a file, which then matches an extension only, and the user can
     * rename a file. Check again where the file is used.
     */
    accept?: string;
    /** Allow more than one file in a selection. */
    multiple?: boolean;
    /** The largest file, in bytes. */
    maxSize?: number;
    /**
     * The most files in one selection, with `multiple`. It does not count the
     * files from earlier selections: keep that total in the consumer. Without
     * `multiple`, a selection holds one file.
     */
    maxFiles?: number;
    disabled?: boolean;
    /** Adds a `*` after the label. The consumer checks that a file was chosen. */
    required?: boolean;
    /** Also take files dropped on the field. @default true */
    dropzone?: boolean;
    /** @default 'Browse files' */
    browseLabel?: string;
    /** The title of the drop zone. @default 'Drag and drop files here' */
    dropLabel?: string;
    /** The line between the title and the button. @default 'or select files from your device' */
    orLabel?: string;
    /**
     * The text for a rejected file. Replaces the English default, so it is how
     * to translate it.
     */
    formatRejection?: (rejection: FileRejection) => string;
    /**
     * The valid files of a selection, once per selection and not when there
     * are none. The files are used as they come: no request is made and no
     * object URL is created.
     */
    onFilesSelected?: (files: File[]) => void;
    /** The files of a selection that were turned away, with the reason each. */
    onFilesRejected?: (rejections: FileRejection[]) => void;
    id?: string;
    className?: string;
    'aria-describedby'?: string;
}

const KB = 1024;
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

function formatBytes(bytes: number) {
    let size = bytes;
    let unit = 0;
    while (size >= KB && unit < UNITS.length - 1) {
        size /= KB;
        unit++;
    }
    return new Intl.NumberFormat(undefined, {
        style: 'unit',
        unit: UNITS[unit],
        maximumFractionDigits: 1,
    }).format(size);
}

/** Decorative: the zone's title says what to do. */
const UploadIcon = () => (
    <svg
        className="tintora-fileupload__icon"
        viewBox="0 0 24 24"
        width="32"
        height="32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M12 13v8" />
        <path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2" />
        <path d="m8 17 4-4 4 4" />
    </svg>
);

const carriesFiles = (e: DragEvent) =>
    Array.from(e.dataTransfer.types).includes('Files');

/**
 * A field to choose files, by browse button or drag and drop. It only
 * collects `File`s: sending them anywhere is the consumer's job. The same
 * checks (`accept`, `maxSize`, `maxFiles`, empty files) run on both ways in.
 */
export function FileUpload({
    label,
    description,
    error,
    accept,
    multiple,
    maxSize,
    maxFiles,
    disabled,
    required,
    dropzone = true,
    browseLabel = 'Browse files',
    dropLabel = 'Drag and drop files here',
    orLabel = 'or select files from your device',
    formatRejection,
    onFilesSelected,
    onFilesRejected,
    id,
    className,
    'aria-describedby': describedBy,
}: FileUploadProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const descriptionId = `${inputId}-description`;
    const errorId = `${inputId}-error`;
    const feedbackId = `${inputId}-feedback`;
    const limit = multiple ? maxFiles : 1;

    const [rejections, setRejections] = useState<FileRejection[]>([]);
    const [dragging, setDragging] = useState(false);
    // dragenter and dragleave fire again for every child the pointer crosses.
    const depth = useRef(0);

    const text = (rejection: FileRejection) => {
        if (formatRejection) return formatRejection(rejection);
        const { name } = rejection.file;
        switch (rejection.reason) {
            case 'invalid-type':
                return `${name}: this file type is not accepted.`;
            case 'too-large':
                return `${name}: larger than ${formatBytes(maxSize ?? 0)}.`;
            case 'empty':
                return `${name}: the file is empty.`;
            case 'too-many':
                return `${name}: only ${limit} ${limit === 1 ? 'file is' : 'files are'} allowed at a time.`;
        }
    };

    const select = (list: File[]) => {
        if (!list.length) return;
        const { accepted, rejected } = validateFiles(list, {
            accept,
            maxSize,
            maxFiles: limit,
        });
        setRejections(rejected);
        if (accepted.length) onFilesSelected?.(accepted);
        if (rejected.length) onFilesRejected?.(rejected);
    };

    const onChange = (e: ChangeEvent<HTMLInputElement>) => {
        const list = Array.from(e.target.files ?? []);
        // So that picking the same file again still fires `change`.
        e.target.value = '';
        select(list);
    };

    // A drag that carries no files (text, a link) is none of our business.
    // One that does is always cancelled, even when disabled: left alone, the
    // browser would open the dropped file and leave the page.
    const drag = {
        onDragEnter(e: DragEvent) {
            if (!carriesFiles(e)) return;
            e.preventDefault();
            if (disabled) return;
            depth.current++;
            setDragging(true);
        },
        onDragOver(e: DragEvent) {
            if (!carriesFiles(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
        },
        onDragLeave(e: DragEvent) {
            if (!carriesFiles(e) || disabled) return;
            depth.current = Math.max(0, depth.current - 1);
            if (!depth.current) setDragging(false);
        },
        onDrop(e: DragEvent) {
            if (!carriesFiles(e)) return;
            e.preventDefault();
            depth.current = 0;
            setDragging(false);
            if (!disabled) select(Array.from(e.dataTransfer.files));
        },
    };

    const hint = description && (
        <span
            id={descriptionId}
            className="tintora-textfield__hint tintora-fileupload__description"
        >
            {description}
        </span>
    );

    return (
        <div
            className={clsx(
                'tintora-textfield',
                'tintora-fileupload',
                disabled && 'tintora-textfield--disabled',
                className,
            )}
        >
            <label htmlFor={inputId} className="tintora-textfield__label">
                {label}
                <RequiredMark show={required} />
            </label>
            <div
                className={clsx(
                    'tintora-fileupload__body',
                    dropzone && 'tintora-fileupload__zone',
                    dropzone && dragging && 'tintora-fileupload__zone--active',
                    dropzone && error && 'tintora-fileupload__zone--error',
                )}
                {...(dropzone && drag)}
            >
                <input
                    type="file"
                    id={inputId}
                    className="tintora-fileupload__input"
                    accept={accept}
                    multiple={multiple}
                    disabled={disabled}
                    required={required}
                    // Its value is cleared after every pick, so a native
                    // `required` would fail a surrounding form that already
                    // has the files. No form owner: it is never submitted or
                    // validated there.
                    form=""
                    aria-invalid={error ? true : undefined}
                    aria-describedby={
                        clsx(
                            description && descriptionId,
                            error && errorId,
                            rejections.length > 0 && feedbackId,
                            describedBy,
                        ) || undefined
                    }
                    onChange={onChange}
                />
                {dropzone && (
                    <>
                        <UploadIcon />
                        <span className="tintora-fileupload__title">
                            {dropLabel}
                        </span>
                        <span className="tintora-fileupload__or">
                            {orLabel}
                        </span>
                    </>
                )}
                {/* A label for the input: it opens the picker with no script,
                    and the input, not this, takes the focus. */}
                <Button
                    as="label"
                    htmlFor={inputId}
                    variant="outline"
                    disabled={disabled}
                >
                    {browseLabel}
                </Button>
                {dropzone && hint}
            </div>
            {!dropzone && hint}
            {error && (
                <span
                    id={errorId}
                    className="tintora-textfield__hint tintora-textfield__hint--error"
                >
                    {error}
                </span>
            )}
            {/* Always in the page, so a screen reader hears what is added. */}
            <div
                id={feedbackId}
                role="status"
                className="tintora-fileupload__feedback"
            >
                {rejections.map((rejection, i) => (
                    <span
                        key={i}
                        className="tintora-textfield__hint tintora-textfield__hint--error"
                    >
                        {text(rejection)}
                    </span>
                ))}
            </div>
        </div>
    );
}
