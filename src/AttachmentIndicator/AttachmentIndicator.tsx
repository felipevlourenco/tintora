'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { clsx } from '../utils/clsx';
import './AttachmentIndicator.css';

export interface AttachmentIndicatorProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children' | 'type' | 'aria-label'
> {
    /**
     * How many attachments. Treated as a whole number from 0 up: a fraction
     * is rounded down, and a negative or non-finite value is 0.
     */
    count: number;
    /**
     * The accessible name, with the real count: "3 attachments". A function
     * gets the count, for plurals in any language. The default is English.
     * @default (n) => n === 1 ? '1 attachment' : `${n} attachments`
     */
    label?: string | ((count: number) => string);
    /** Replaces the paperclip. Hidden from assistive tech. */
    icon?: ReactNode;
    /**
     * `medium` is a 40px chip; `small` is 24px, for a table row. Both forms
     * share them. @default 'medium'
     */
    size?: 'small' | 'medium';
    /**
     * The button's fill: `outline` is the bordered chip. A static indicator is
     * always the outline. @default 'outline'
     */
    variant?: 'outline' | 'ghost' | 'secondary';
    /**
     * Draw the icon alone for zero, e.g. as the place to add the first
     * attachment. Without it, zero draws nothing. @default false
     */
    showEmpty?: boolean;
    /** Above this it reads "99+". The accessible name keeps the real count. @default 99 */
    maxCount?: number;
}

const Paperclip = (
    <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M17 7v7a5 5 0 0 1-10 0V6a3 3 0 0 1 6 0v8.5a1 1 0 0 1-2 0V8" />
    </svg>
);

const defaultLabel = (count: number) =>
    count === 0
        ? 'No attachments'
        : count === 1
          ? '1 attachment'
          : `${count} attachments`;

/**
 * A paperclip and a count, for a table row, a card or a detail header. Give
 * it `onClick` and it is a button, which is also what makes it a `Popover`
 * trigger (the Popover passes the click and the `aria-*`); without one it is
 * a plain image with a name.
 *
 * If you only need a round paperclip button with a badge, `IconButton` with
 * `badge` is enough. This adds the count beside the icon, the zero and
 * overflow rules, a name that carries the real count, and the static form.
 *
 * A static indicator cannot take focus, so a `Tooltip` on it appears on hover
 * only: make it interactive if the tooltip matters to keyboard users. It
 * fetches nothing: what the attachments are is the parent's to load.
 */
export function AttachmentIndicator({
    count,
    label,
    icon = Paperclip,
    size = 'medium',
    variant = 'outline',
    showEmpty = false,
    maxCount = 99,
    disabled,
    onClick,
    className,
    ...props
}: AttachmentIndicatorProps) {
    const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    if (n === 0 && !showEmpty) return null;

    const name =
        typeof label === 'function' ? label(n) : (label ?? defaultLabel(n));
    const text = n === 0 ? null : n > maxCount ? `${maxCount}+` : String(n);

    const chip = clsx(
        'tintora-attachment-indicator',
        `tintora-attachment-indicator--${size}`,
    );

    if (!onClick) {
        return (
            <span
                {...(props as HTMLAttributes<HTMLSpanElement>)}
                role="img"
                aria-label={name}
                className={clsx(
                    chip,
                    'tintora-attachment-indicator--static',
                    disabled && 'tintora-attachment-indicator--disabled',
                    className,
                )}
            >
                <span
                    className="tintora-attachment-indicator__icon"
                    aria-hidden="true"
                >
                    {icon}
                </span>
                {text}
            </span>
        );
    }

    return (
        <Button
            {...props}
            variant={variant}
            size={size}
            disabled={disabled}
            onClick={onClick}
            aria-label={name}
            leadingIcon={icon}
            className={clsx(chip, className)}
        >
            {text}
        </Button>
    );
}
