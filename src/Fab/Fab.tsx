import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '../Button/Button';
import { clsx } from '../utils/clsx';
import './Fab.css';

export type FabPosition =
    'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';

export type FabProps = Omit<
    ButtonProps,
    | 'children'
    | 'type'
    | 'variant'
    | 'size'
    | 'leadingIcon'
    | 'trailingIcon'
    | 'fullWidth'
    | 'aria-label'
> & {
    icon: ReactNode;
    /** There is no visible text, so an accessible name is required. */
    'aria-label': string;
    /**
     * The corner it is pinned to. `start` and `end` follow the text direction.
     * @default 'bottom-end'
     */
    position?: FabPosition;
    /**
     * Pins it to the corner of the nearest positioned ancestor (give that
     * `position: relative`) instead of the corner of the screen.
     */
    absolute?: boolean;
};

/** The classes that pin an element to a corner. Shared with `SpeedDial`. */
export const cornerClass = (position: FabPosition, absolute?: boolean) =>
    clsx(
        'tintora-fab-corner',
        `tintora-fab-corner--${position}`,
        absolute && 'tintora-fab-corner--absolute',
    );

/** The round button on its own, not pinned. Shared with `SpeedDial`. */
export function FabButton({
    icon,
    className,
    ...props
}: Omit<FabProps, 'position' | 'absolute'>) {
    return (
        <Button
            {...props}
            variant="primary"
            size="large"
            className={clsx('tintora-fab', className)}
        >
            <span className="tintora-fab__icon" aria-hidden="true">
                {icon}
            </span>
        </Button>
    );
}

/**
 * A floating action button: the main action of a screen, pinned to a corner.
 * It can be the `trigger` of a `Menu` or a `Popover`.
 */
export function Fab({
    position = 'bottom-end',
    absolute,
    className,
    ...props
}: FabProps) {
    return (
        <FabButton
            {...props}
            className={clsx(cornerClass(position, absolute), className)}
        />
    );
}
