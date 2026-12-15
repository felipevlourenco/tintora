import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import type { FileItemData } from './FileItem';
import { FileList, type FileListProps } from './FileList';

const files: FileItemData[] = [
    { id: 'a', name: 'invoice.pdf', sizeBytes: 2048 },
    { id: 'b', name: 'receipt.pdf', status: 'error' },
    { id: 'c', name: 'contract.pdf', status: 'uploading', progress: 40 },
];
const setup = (props: Partial<FileListProps> = {}) =>
    render(<FileList files={files} aria-label="Attachments" {...props} />);
const list = () => screen.getByRole('list', { name: 'Attachments' });

describe('FileList', () => {
    it('is a list with one item per file, in the order given', () => {
        setup();
        const items = within(list()).getAllByRole('listitem');
        expect(items.map((li) => li.textContent)).toEqual([
            expect.stringContaining('invoice.pdf'),
            expect.stringContaining('receipt.pdf'),
            expect.stringContaining('contract.pdf'),
        ]);
    });

    it('keeps each row when the order changes, so state does not jump', () => {
        const { rerender } = setup();
        const before = screen.getAllByRole('listitem')[1];
        rerender(
            <FileList files={[files[1], files[0], files[2]]} aria-label="A" />,
        );
        expect(screen.getAllByRole('listitem')[0]).toBe(before);
    });

    it('shows a mix of states side by side', () => {
        setup({ onRemove: vi.fn() });
        expect(screen.getByText('Upload failed')).toBeInTheDocument();
        expect(screen.getByText('Uploading · 40%')).toBeInTheDocument();
        expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    });

    it('is named by its heading, at the level asked for', () => {
        render(
            <FileList files={files} heading="Attachments" headingLevel={4} />,
        );
        const heading = screen.getByRole('heading', {
            level: 4,
            name: 'Attachments',
        });
        expect(screen.getByRole('list')).toHaveAccessibleName('Attachments');
        expect(heading).toBeInTheDocument();
    });

    it('shows the empty slot instead of a list when there are no files', () => {
        render(<FileList files={[]} empty={<p>No files yet</p>} />);
        expect(screen.getByText('No files yet')).toBeInTheDocument();
        expect(screen.queryByRole('list')).toBeNull();
    });

    it('keeps the heading above the empty slot', () => {
        render(<FileList files={[]} heading="Files" empty={<p>None</p>} />);
        expect(
            screen.getByRole('heading', { name: 'Files' }),
        ).toBeInTheDocument();
        expect(screen.getByText('None')).toBeInTheDocument();
    });

    it('renders nothing but the heading when empty and there is no slot', () => {
        const { container } = render(<FileList files={[]} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('calls back with the id of the file whose button was pressed', async () => {
        const onRemove = vi.fn();
        const onRetry = vi.fn();
        const onCancel = vi.fn();
        setup({ onRemove, onRetry, onCancel });
        await userEvent.click(
            screen.getByRole('button', { name: 'Remove invoice.pdf' }),
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Retry receipt.pdf' }),
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Cancel contract.pdf' }),
        );
        expect(onRemove).toHaveBeenCalledExactlyOnceWith('a');
        expect(onRetry).toHaveBeenCalledExactlyOnceWith('b');
        expect(onCancel).toHaveBeenCalledExactlyOnceWith('c');
    });

    it('has no buttons when there are no callbacks', () => {
        setup();
        expect(screen.queryAllByRole('button')).toHaveLength(0);
    });

    it('passes compact, disabled and the labels to every row', () => {
        const { container } = setup({
            compact: true,
            disabled: true,
            onRemove: vi.fn(),
            statusLabels: { error: 'Falhou' },
            formatActionLabel: (_, name) => `x ${name}`,
        });
        expect(container.firstChild).toHaveClass('tintora-file-list--compact');
        expect(screen.getByText('Falhou')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'x invoice.pdf' }),
        ).toBeDisabled();
    });

    it('does not sort, remove or change the files it is given', () => {
        const copy = structuredClone(files);
        setup({ onRemove: vi.fn() });
        expect(files).toEqual(copy);
    });

    it('has no accessibility violations', async () => {
        const { container } = render(
            <FileList
                files={files}
                heading="Attachments"
                onRemove={vi.fn()}
                onRetry={vi.fn()}
                onCancel={vi.fn()}
            />,
        );
        await expectNoA11yViolations(container);
    });

    it('has no accessibility violations when empty', async () => {
        const { container } = render(
            <FileList files={[]} heading="Files" empty={<p>None</p>} />,
        );
        await expectNoA11yViolations(container);
    });
});
