import type { ReactNode } from 'react';
import { clsx } from '../utils/clsx';

export type SpeedDialItemProps = {
    label: ReactNode;
    /** A second line under the label. */
    description?: ReactNode;
    className?: string;
} & (
    | {
          /**
           * Makes the item a button. The dial closes after it runs. Leave it
           * out for an item that only informs.
           */
          onSelect: () => void;
          /** Drawn in the round button. */
          icon: ReactNode;
      }
    | { onSelect?: never; icon?: ReactNode }
);

/** One entry in a `SpeedDial`: an action, or a card of information. */
export function SpeedDialItem({
    label,
    description,
    icon,
    onSelect,
    className,
}: SpeedDialItemProps) {
    const content = (
        <>
            <span className="tintora-speed-dial__text">
                <span className="tintora-speed-dial__label">{label}</span>
                {description && (
                    <span className="tintora-speed-dial__description">
                        {description}
                    </span>
                )}
            </span>
            {icon && (
                <span className="tintora-speed-dial__icon" aria-hidden="true">
                    {icon}
                </span>
            )}
        </>
    );

    return (
        <li className={clsx('tintora-speed-dial__item', className)}>
            {onSelect ? (
                <button
                    type="button"
                    className="tintora-speed-dial__action"
                    onClick={onSelect}
                >
                    {content}
                </button>
            ) : (
                <div className="tintora-speed-dial__card">{content}</div>
            )}
        </li>
    );
}
