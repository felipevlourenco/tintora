export type FileRejectionReason =
    'invalid-type' | 'too-large' | 'empty' | 'too-many';

export interface FileRejection {
    file: File;
    reason: FileRejectionReason;
}

export interface ValidateOptions {
    accept?: string;
    maxSize?: number;
    maxFiles?: number;
}

/**
 * The native `accept` rules, which a drop does not get for free: `.ext`
 * against the file name, `type/subtype` and `type/*` against its MIME type,
 * all case-insensitive, and any one entry is enough. A browser that reports no
 * type (`file.type === ''`) cannot match a MIME entry, only an extension.
 */
export function acceptsFile(file: File, accept?: string): boolean {
    const entries = (accept ?? '')
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);
    if (!entries.length) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return entries.some((entry) =>
        entry.startsWith('.')
            ? name.endsWith(entry)
            : entry.endsWith('/*')
              ? type.startsWith(entry.slice(0, -1))
              : entry.includes('/') && type === entry,
    );
}

/**
 * Sorts a selection into the files to use and the ones to report. Each file
 * gets one reason, the first that applies: `invalid-type`, `empty`,
 * `too-large`. Of the valid files, the first `maxFiles` are kept and the rest
 * are `too-many`. Rejections keep the order the files came in.
 */
export function validateFiles(
    files: File[],
    { accept, maxSize, maxFiles = Infinity }: ValidateOptions,
): { accepted: File[]; rejected: FileRejection[] } {
    const accepted: File[] = [];
    const rejected: FileRejection[] = [];
    for (const file of files) {
        const reason: FileRejectionReason | undefined = !acceptsFile(
            file,
            accept,
        )
            ? 'invalid-type'
            : file.size === 0
              ? 'empty'
              : maxSize !== undefined && file.size > maxSize
                ? 'too-large'
                : accepted.length >= maxFiles
                  ? 'too-many'
                  : undefined;
        if (reason) rejected.push({ file, reason });
        else accepted.push(file);
    }
    return { accepted, rejected };
}
