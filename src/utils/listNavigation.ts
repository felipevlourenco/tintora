// Shared by the lists you type into: Combobox and CommandPalette.

/** Lower case with the accents removed, so "sao" finds "São Paulo". */
export const fold = (text: string) =>
    text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The next enabled item in a direction; stays put at the ends. */
export const stepEnabled = (
    list: readonly { disabled?: boolean }[],
    from: number,
    direction: 1 | -1,
) => {
    for (let i = from + direction; i >= 0 && i < list.length; i += direction) {
        if (!list[i].disabled) return i;
    }
    return from;
};
