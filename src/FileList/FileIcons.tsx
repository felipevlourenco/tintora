import type { ReactNode } from 'react';

// 24px outline icons, drawn with the text colour. Decorative: the buttons
// that hold them carry the name.
const icon = (...paths: string[]): ReactNode => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        {paths.map((d) => (
            <path key={d} d={d} />
        ))}
    </svg>
);

export const FileGlyph = icon(
    'M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M14 3v5h5',
    'M8 13h8',
    'M8 17h5',
);
export const EyeIcon = icon(
    'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z',
    'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
);
export const DownloadIcon = icon('M12 4v11', 'm7 11 5 5 5-5', 'M5 20h14');
export const TrashIcon = icon(
    'M4 7h16',
    'M10 11v6',
    'M14 11v6',
    'M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12',
    'M9 7V4h6v3',
);
export const RetryIcon = icon(
    'M20 11a8 8 0 0 0-14.5-4.5L4 8',
    'M4 4v4h4',
    'M4 13a8 8 0 0 0 14.5 4.5L20 16',
    'M20 20v-4h-4',
);
export const CloseIcon = icon('M6 6l12 12', 'M18 6 6 18');
