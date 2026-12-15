import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Popover } from '../Popover/Popover';
import { expectNoA11yViolations } from '../test-utils';
import { Tooltip } from '../Tooltip/Tooltip';
import {
    AttachmentIndicator,
    type AttachmentIndicatorProps,
} from './AttachmentIndicator';

const setup = (props: Partial<AttachmentIndicatorProps> = {}) =>
    render(<AttachmentIndicator count={3} {...props} />);

describe('AttachmentIndicator', () => {
    describe('visibility', () => {
        it('draws nothing for zero', () => {
            const { container } = setup({ count: 0 });
            expect(container).toBeEmptyDOMElement();
        });

        it('draws nothing for zero even when interactive', () => {
            const { container } = setup({ count: 0, onClick: vi.fn() });
            expect(container).toBeEmptyDOMElement();
        });

        it('with showEmpty, draws the icon alone, as a place to add one', () => {
            setup({ count: 0, showEmpty: true, onClick: vi.fn() });
            const button = screen.getByRole('button', {
                name: 'No attachments',
            });
            expect(button.querySelector('svg')).toBeInTheDocument();
            expect(button).not.toHaveTextContent('0');
        });
    });

    describe('count', () => {
        it('shows the count next to a paperclip hidden from assistive tech', () => {
            const { container } = setup();
            expect(screen.getByText('3')).toBeInTheDocument();
            const icon = container.querySelector('svg');
            expect(icon).toBeInTheDocument();
            expect(icon?.closest('[aria-hidden="true"]')).toBeInTheDocument();
        });

        it('names the count, singular and plural', () => {
            const { unmount } = setup({ count: 1 });
            expect(screen.getByRole('img')).toHaveAccessibleName(
                '1 attachment',
            );
            unmount();
            setup({ count: 3 });
            expect(screen.getByRole('img')).toHaveAccessibleName(
                '3 attachments',
            );
        });

        it('shows 99+ past maxCount and keeps the full count in the name', () => {
            setup({ count: 250 });
            expect(screen.getByText('99+')).toBeInTheDocument();
            expect(screen.queryByText('250')).toBeNull();
            expect(screen.getByRole('img')).toHaveAccessibleName(
                '250 attachments',
            );
        });

        it('takes another maxCount, and shows the count at the limit as it is', () => {
            const { unmount } = setup({ count: 10, maxCount: 9 });
            expect(screen.getByText('9+')).toBeInTheDocument();
            unmount();
            setup({ count: 9, maxCount: 9 });
            expect(screen.getByText('9')).toBeInTheDocument();
        });

        it.each([
            [-4, 'draws nothing'],
            [Number.NaN, 'draws nothing'],
            [Number.POSITIVE_INFINITY, 'draws nothing'],
        ])('treats %s as zero and %s', (count) => {
            const { container } = setup({ count });
            expect(container).toBeEmptyDOMElement();
        });

        it('rounds a fraction down', () => {
            setup({ count: 2.9 });
            expect(screen.getByText('2')).toBeInTheDocument();
        });
    });

    describe('label', () => {
        it('takes a string, used as it is', () => {
            setup({ label: '3 anexos' });
            expect(screen.getByRole('img')).toHaveAccessibleName('3 anexos');
        });

        it('takes a function of the count, for plurals in any language', () => {
            const label = vi.fn((n: number) => `${n} Anhänge`);
            setup({ count: 250, label });
            expect(label).toHaveBeenCalledWith(250);
            expect(screen.getByRole('img')).toHaveAccessibleName('250 Anhänge');
        });

        it('has a label for the empty case in the default', () => {
            setup({ count: 0, showEmpty: true });
            expect(screen.getByRole('img')).toHaveAccessibleName(
                'No attachments',
            );
        });
    });

    describe('static', () => {
        it('is an image with a name, not a control, when nothing handles a click', () => {
            const { container } = setup();
            expect(screen.queryByRole('button')).toBeNull();
            expect(container.firstChild).toHaveAttribute('role', 'img');
            expect(container.firstChild).not.toHaveAttribute('tabindex');
        });

        it('is the same chip as the button, in the same two sizes', () => {
            const { container, unmount } = setup();
            expect(container.firstChild).toHaveClass(
                'tintora-attachment-indicator--medium',
            );
            unmount();
            const { container: small } = setup({ size: 'small' });
            expect(small.firstChild).toHaveClass(
                'tintora-attachment-indicator--small',
            );
        });

        it('keeps the className, and dims when disabled', () => {
            const { container } = setup({
                className: 'custom',
                disabled: true,
            });
            expect(container.firstChild).toHaveClass(
                'tintora-attachment-indicator',
                'tintora-attachment-indicator--static',
                'tintora-attachment-indicator--disabled',
                'custom',
            );
        });
    });

    describe('interactive', () => {
        it('is a native button of type button, named by the label', () => {
            setup({ onClick: vi.fn() });
            const button = screen.getByRole('button', {
                name: '3 attachments',
            });
            expect(button.tagName).toBe('BUTTON');
            expect(button).toHaveAttribute('type', 'button');
            expect(button).toHaveClass('tintora-button');
        });

        it('calls onClick once on a click, Enter and Space', async () => {
            const onClick = vi.fn();
            setup({ onClick });
            const button = screen.getByRole('button');
            await userEvent.click(button);
            expect(onClick).toHaveBeenCalledTimes(1);
            expect(button).toHaveFocus();
            await userEvent.keyboard('{Enter}');
            expect(onClick).toHaveBeenCalledTimes(2);
            await userEvent.keyboard(' ');
            expect(onClick).toHaveBeenCalledTimes(3);
        });

        it('does not submit a form around it', async () => {
            const onSubmit = vi.fn((e) => e.preventDefault());
            render(
                <form onSubmit={onSubmit}>
                    <AttachmentIndicator count={2} onClick={vi.fn()} />
                </form>,
            );
            await userEvent.click(screen.getByRole('button'));
            expect(onSubmit).not.toHaveBeenCalled();
        });

        it('does nothing when disabled', async () => {
            const onClick = vi.fn();
            setup({ onClick, disabled: true });
            const button = screen.getByRole('button');
            expect(button).toBeDisabled();
            await userEvent.click(button);
            expect(onClick).not.toHaveBeenCalled();
        });

        it('passes aria attributes and handlers on to the button', () => {
            setup({
                onClick: vi.fn(),
                'aria-expanded': true,
                'aria-controls': 'panel',
                'aria-haspopup': 'dialog',
                id: 'att',
            });
            const button = screen.getByRole('button');
            expect(button).toHaveAttribute('aria-expanded', 'true');
            expect(button).toHaveAttribute('aria-controls', 'panel');
            expect(button).toHaveAttribute('aria-haspopup', 'dialog');
            expect(button).toHaveAttribute('id', 'att');
        });

        it('sets its size and variant, medium and outline by default', () => {
            const { unmount } = setup({ onClick: vi.fn() });
            expect(screen.getByRole('button')).toHaveClass(
                'tintora-attachment-indicator--medium',
                'tintora-button--medium',
                'tintora-button--outline',
            );
            unmount();
            setup({ onClick: vi.fn(), size: 'small', variant: 'secondary' });
            expect(screen.getByRole('button')).toHaveClass(
                'tintora-attachment-indicator--small',
                'tintora-button--small',
                'tintora-button--secondary',
            );
        });
    });

    describe('icon', () => {
        it('takes another icon in place of the paperclip', () => {
            setup({ icon: <svg data-testid="own" /> });
            expect(screen.getByTestId('own')).toBeInTheDocument();
        });
    });

    describe('composition', () => {
        function WithPopover() {
            const [open, setOpen] = useState(false);
            return (
                <Popover
                    open={open}
                    onOpenChange={setOpen}
                    title="Attachments"
                    trigger={
                        <AttachmentIndicator count={3} onClick={() => {}} />
                    }
                >
                    <p>invoice.pdf</p>
                </Popover>
            );
        }

        it('is a Popover trigger: one button, expanded while open', async () => {
            render(<WithPopover />);
            const trigger = screen.getByRole('button', {
                name: '3 attachments',
            });
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
            await userEvent.click(trigger);
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByText('invoice.pdf')).toBeInTheDocument();
            expect(trigger.querySelector('button')).toBeNull();
            expect(trigger.closest('button')).toBe(trigger);
            await userEvent.keyboard('{Escape}');
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });

        it('is a Tooltip trigger: the tooltip describes it on focus', async () => {
            render(
                <Tooltip content="3 files">
                    <AttachmentIndicator count={3} onClick={() => {}} />
                </Tooltip>,
            );
            await userEvent.tab();
            expect(screen.getByRole('tooltip')).toHaveTextContent('3 files');
            expect(screen.getByRole('button')).toHaveAccessibleDescription(
                '3 files',
            );
        });
    });

    describe('network', () => {
        it('makes no request', async () => {
            const fetchSpy = vi.fn();
            vi.stubGlobal('fetch', fetchSpy);
            setup({ onClick: vi.fn() });
            await userEvent.hover(screen.getByRole('button'));
            await userEvent.click(screen.getByRole('button'));
            expect(fetchSpy).not.toHaveBeenCalled();
            vi.unstubAllGlobals();
        });
    });

    describe('accessibility', () => {
        it.each([
            ['static', {}],
            ['interactive', { onClick: () => {} }],
            ['disabled', { onClick: () => {}, disabled: true }],
            ['empty, to add', { count: 0, showEmpty: true, onClick: () => {} }],
            ['large', { count: 250, onClick: () => {} }],
        ] as const)('has no violations when %s', async (_name, props) => {
            const { container } = setup(props);
            await expectNoA11yViolations(container);
        });
    });
});
