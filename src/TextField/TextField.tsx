'use client';

import { useId, type InputHTMLAttributes } from 'react';
import { clsx } from '../utils/clsx';
import { RequiredMark } from './RequiredMark';
import './TextField.css';

export interface TextFieldProps extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'size'
> {
    /** Always visible: a text field is never unlabeled. */
    label: string;
    hint?: string;
    /** Replaces the hint and marks the input invalid. */
    error?: string;
    /**
     * Defaults to `large` (48px), the field's original height. Button defaults
     * to `medium`, so give both the same size when they share a row.
     */
    size?: 'small' | 'medium' | 'large';
}

export function TextField({
    label,
    hint,
    error,
    id,
    className,
    disabled,
    required,
    size = 'large',
    'aria-describedby': describedBy,
    'aria-invalid': ariaInvalid,
    ...props
}: TextFieldProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const message = error ?? hint;

    return (
        <div
            className={clsx(
                'tintora-textfield',
                disabled && 'tintora-textfield--disabled',
                className,
            )}
        >
            <label htmlFor={inputId} className="tintora-textfield__label">
                {label}
                <RequiredMark show={required} />
            </label>
            <input
                {...props}
                id={inputId}
                disabled={disabled}
                required={required}
                className={clsx(
                    'tintora-textfield__input',
                    `tintora-textfield__input--${size}`,
                )}
                aria-invalid={error ? true : ariaInvalid}
                aria-describedby={
                    clsx(message && messageId, describedBy) || undefined
                }
            />
            {message && (
                <span
                    id={messageId}
                    className={clsx(
                        'tintora-textfield__hint',
                        error && 'tintora-textfield__hint--error',
                    )}
                >
                    {message}
                </span>
            )}
        </div>
    );
}
