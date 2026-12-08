'use client';

import {
    useId,
    useRef,
    useState,
    type FocusEvent,
    type MouseEvent,
    type ReactNode,
} from 'react';
import { cornerClass, FabButton, type FabPosition } from '../Fab/Fab';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useOutsidePress } from '../hooks/useOutsidePress';
import { clsx } from '../utils/clsx';
import './SpeedDial.css';

export interface SpeedDialProps {
    /** The button's icon while closed. Any icon. */
    icon: ReactNode;
    /** The button's icon while open. @default a close (×) icon */
    openIcon?: ReactNode;
    /** Names the button for assistive tech, such as "Create". Required. */
    'aria-label': string;
    /** `SpeedDialItem`s, the first one nearest the button. A few: 2 to 6. */
    children: ReactNode;
    /**
     * The corner it is pinned to. Items open away from that edge.
     * @default 'bottom-end'
     */
    position?: FabPosition;
    /**
     * Pins it to the corner of the nearest positioned ancestor instead of the
     * corner of the screen.
     */
    absolute?: boolean;
    /** Called when it opens or closes. */
    onOpenChange?: (open: boolean) => void;
    className?: string;
}

const closeIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
    >
        <path d="M6 6l12 12M18 6L6 18" />
    </svg>
);

/**
 * A floating action button that fans out a few items. Items with `onSelect`
 * are buttons; items without it are information cards. Escape, an outside
 * press, tabbing away or choosing an action closes it.
 *
 * It is a disclosure, not an ARIA menu: a menu may only hold actions.
 */
export function SpeedDial({
    icon,
    openIcon = closeIcon,
    'aria-label': ariaLabel,
    children,
    position = 'bottom-end',
    absolute,
    onOpenChange,
    className,
}: SpeedDialProps) {
    const id = useId();
    const [open, setOpenState] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    const setOpen = (next: boolean) => {
        setOpenState(next);
        onOpenChange?.(next);
    };

    const close = () => {
        // The focused item is about to be hidden, so focus goes to the button.
        if (listRef.current?.contains(document.activeElement)) {
            (rootRef.current?.firstElementChild as HTMLElement).focus();
        }
        setOpen(false);
    };

    useEscapeKey(open, close);
    useOutsidePress(open, rootRef, close);

    // Tabbing away closes it. A press on an information card is not that: it
    // sends focus nowhere, or up to a focusable ancestor such as a dialog.
    const handleBlur = (event: FocusEvent) => {
        const root = rootRef.current;
        const next = event.relatedTarget;
        if (!open || !root || !next) return;
        if (!root.contains(next) && !next.contains(root)) setOpen(false);
    };

    // Choosing an action closes it. Pressing an information card does not.
    const handleListClick = (event: MouseEvent) => {
        if ((event.target as Element).closest('.tintora-speed-dial__action')) {
            close();
        }
    };

    return (
        <div
            ref={rootRef}
            className={clsx(
                'tintora-speed-dial',
                `tintora-speed-dial--${position}`,
                cornerClass(position, absolute),
                className,
            )}
            onBlur={handleBlur}
        >
            {/* Before the list in the DOM, so Tab goes from it into the items. */}
            <FabButton
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
                icon={
                    <span className="tintora-speed-dial__swap">
                        <span className="tintora-speed-dial__swap-closed">
                            {icon}
                        </span>
                        <span className="tintora-speed-dial__swap-open">
                            {openIcon}
                        </span>
                    </span>
                }
            />
            {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- delegation: the buttons inside handle the keyboard */}
            <ul
                id={id}
                ref={listRef}
                className="tintora-speed-dial__list"
                hidden={!open}
                onClick={handleListClick}
            >
                {children}
            </ul>
        </div>
    );
}
