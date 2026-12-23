'use client';

import {
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { Modal } from '../Modal/Modal';
import { SearchInput } from '../SearchInput/SearchInput';
import { fold, stepEnabled } from '../utils/listNavigation';
import './CommandPalette.css';

export interface CommandPaletteItem {
    /** Unique among the items. */
    value: string;
    label: string;
    /** Runs after the palette has closed, so it can move focus. */
    onSelect: () => void;
    /** A heading; items that share one are listed together. */
    group?: string;
    /** Matched by the search, not shown. */
    keywords?: string[];
    icon?: ReactNode;
    /** Shown at the end of the row, such as a shortcut: "⌘N". */
    hint?: string;
    disabled?: boolean;
}

export interface CommandPaletteProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: readonly CommandPaletteItem[];
    /** The accessible name of the dialog and the input. Not shown. */
    label: string;
    placeholder?: string;
    /** Shown when nothing matches what was typed. @default 'No results' */
    emptyLabel?: string;
    /** The close button's accessible name. @default 'Close' */
    closeLabel?: string;
    /**
     * Toggle with Cmd+K on a Mac and Ctrl+K elsewhere. The palette has to be
     * mounted while closed for this. A key press that something else already
     * handled with `preventDefault()` is left alone.
     * @default true
     */
    shortcut?: boolean;
}

/**
 * A searchable list of actions in a `Modal`. Focus stays in the input: the
 * arrows move through the list and Enter runs the highlighted item.
 */
export function CommandPalette({
    open,
    onOpenChange,
    items,
    label,
    placeholder,
    emptyLabel = 'No results',
    closeLabel,
    shortcut = true,
}: CommandPaletteProps) {
    const id = useId();
    const listId = `${id}-list`;
    const listRef = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState('');
    // The item moved to, or null for "the first one".
    const [activeValue, setActiveValue] = useState<string | null>(null);

    // Start over on every opening. Done while rendering, not on close, so the
    // list does not change while the dialog fades out.
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) {
            setQuery('');
            setActiveValue(null);
        }
    }

    const needle = fold(query.trim());
    const groups = new Map<string | undefined, CommandPaletteItem[]>();
    for (const item of items) {
        const words = [item.label, ...(item.keywords ?? [])];
        if (!words.some((word) => fold(word).includes(needle))) continue;
        const group = groups.get(item.group);
        if (group) group.push(item);
        else groups.set(item.group, [item]);
    }
    // The order on screen, which is the order the arrows follow.
    const shown = [...groups.values()].flat();

    const first = shown.findIndex((item) => !item.disabled);
    const moved = shown.findIndex(
        (item) => item.value === activeValue && !item.disabled,
    );
    const activeIndex = moved >= 0 ? moved : first;
    const optionId = (index: number) => `${id}-option-${index}`;

    useEffect(() => {
        if (!shortcut) return;
        const handleShortcut = (event: globalThis.KeyboardEvent) => {
            const mac = /Mac|iPhone|iPad/.test(navigator.platform);
            if (
                event.defaultPrevented ||
                !(mac ? event.metaKey : event.ctrlKey) ||
                event.altKey ||
                event.shiftKey ||
                event.key.toLowerCase() !== 'k'
            ) {
                return;
            }
            event.preventDefault();
            if (!event.repeat) onOpenChange(!open);
        };
        document.addEventListener('keydown', handleShortcut);
        return () => document.removeEventListener('keydown', handleShortcut);
    }, [shortcut, open, onOpenChange]);

    useEffect(() => {
        const list = listRef.current;
        if (!open || !list) return;
        // Back to the very top for the first item, to keep its heading in view.
        if (activeIndex === first) list.scrollTop = 0;
        else {
            document
                .getElementById(`${id}-option-${activeIndex}`)
                ?.scrollIntoView?.({ block: 'nearest' });
        }
    }, [open, activeIndex, first, id]);

    const run = (item: CommandPaletteItem) => {
        if (item.disabled) return;
        // An open modal leaves the page inert, and closing it moves focus. Both
        // have to be over before the action runs, without leaving the click or
        // key press that allows it to open a window or write the clipboard.
        flushSync(() => onOpenChange(false));
        item.onSelect();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // Enter and Escape belong to the IME while it is composing.
        if (event.nativeEvent.isComposing) return;
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                const next = stepEnabled(
                    shown,
                    activeIndex,
                    event.key === 'ArrowDown' ? 1 : -1,
                );
                setActiveValue(shown[next]?.value ?? null);
                return;
            }
            case 'Enter':
                event.preventDefault();
                if (activeIndex >= 0) run(shown[activeIndex]);
                return;
            case 'Escape':
                // A search field would otherwise use it to clear itself.
                event.preventDefault();
                onOpenChange(false);
        }
    };

    const renderOption = (item: CommandPaletteItem) => {
        const index = shown.indexOf(item);
        return (
            // Focus stays on the input; the keyboard drives the option through
            // aria-activedescendant, so the option itself is not focusable.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
            <div
                key={item.value}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                aria-disabled={item.disabled || undefined}
                className="tintora-command-palette__option"
                onClick={() => run(item)}
                onMouseMove={() => {
                    if (!item.disabled) setActiveValue(item.value);
                }}
            >
                {item.icon && (
                    <span
                        className="tintora-command-palette__icon"
                        aria-hidden="true"
                    >
                        {item.icon}
                    </span>
                )}
                <span className="tintora-command-palette__label">
                    {item.label}
                </span>
                {item.hint && (
                    <span className="tintora-command-palette__hint">
                        {item.hint}
                    </span>
                )}
            </div>
        );
    };

    return (
        <Modal
            open={open}
            onClose={() => onOpenChange(false)}
            title={label}
            closeLabel={closeLabel}
            className="tintora-command-palette"
        >
            <SearchInput
                className="tintora-command-palette__search"
                data-autofocus
                role="combobox"
                aria-label={label}
                aria-autocomplete="list"
                aria-expanded={shown.length > 0}
                aria-controls={shown.length > 0 ? listId : undefined}
                aria-activedescendant={
                    activeIndex >= 0 ? optionId(activeIndex) : undefined
                }
                autoComplete="off"
                spellCheck={false}
                placeholder={placeholder}
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveValue(null);
                }}
                onKeyDown={handleKeyDown}
            />
            {shown.length > 0 && (
                <div
                    ref={listRef}
                    id={listId}
                    role="listbox"
                    // Out of the tab order: focus stays in the input.
                    tabIndex={-1}
                    aria-label={label}
                    className="tintora-command-palette__list"
                    // Keep focus in the input when clicking an option.
                    onMouseDown={(event) => event.preventDefault()}
                >
                    {[...groups].map(([group, members], index) =>
                        group === undefined ? (
                            members.map(renderOption)
                        ) : (
                            <div
                                key={group}
                                role="group"
                                aria-labelledby={`${id}-group-${index}`}
                                className="tintora-command-palette__group"
                            >
                                <div
                                    id={`${id}-group-${index}`}
                                    role="presentation"
                                    className="tintora-command-palette__heading"
                                >
                                    {group}
                                </div>
                                {members.map(renderOption)}
                            </div>
                        ),
                    )}
                </div>
            )}
            {/* Always there, so that its text is announced when it appears. */}
            <div role="status" className="tintora-command-palette__empty">
                {shown.length === 0 && emptyLabel}
            </div>
        </Modal>
    );
}
