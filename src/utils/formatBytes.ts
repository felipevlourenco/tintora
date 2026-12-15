const KB = 1024;
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/** A size in the reader's locale: `1536` is "1.5 kB". */
export function formatBytes(bytes: number) {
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
