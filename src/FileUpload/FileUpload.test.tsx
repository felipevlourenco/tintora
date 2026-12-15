import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import { FileUpload, type FileUploadProps } from './FileUpload';

const file = (name = 'a.pdf', type = 'application/pdf', size = 10) =>
    new File([new Uint8Array(size)], name, { type });

// The picker filters by `accept` before it ever fires `change`; these tests
// want the component's own validation to see every file.
const user = () => userEvent.setup({ applyAccept: false });

const setup = (props: Partial<FileUploadProps> = {}) => {
    const onFilesSelected = vi.fn();
    const onFilesRejected = vi.fn();
    const utils = render(
        <FileUpload
            label="Invoice"
            onFilesSelected={onFilesSelected}
            onFilesRejected={onFilesRejected}
            {...props}
        />,
    );
    return { ...utils, onFilesSelected, onFilesRejected };
};
const input = () => screen.getByLabelText(/^Invoice/) as HTMLInputElement;
const zone = (container: HTMLElement) =>
    container.querySelector('.tintora-fileupload__zone') as HTMLElement;

const drop = (target: HTMLElement, files: File[], types = ['Files']) =>
    fireEvent.drop(target, { dataTransfer: { files, types } });

const ACTIVE = 'tintora-fileupload__zone--active';

afterEach(() => vi.restoreAllMocks());

describe('FileUpload', () => {
    describe('markup', () => {
        it('is a file input named by the visible label and the browse button', () => {
            setup();
            expect(input()).toHaveAttribute('type', 'file');
            expect(input()).toHaveAccessibleName('Invoice Browse files');
            expect(screen.getByText('Invoice').tagName).toBe('LABEL');
        });

        it("browses with a Button drawn as the input's label", async () => {
            setup();
            const browse = screen.getByText('Browse files');
            expect(browse.tagName).toBe('LABEL');
            expect(browse).toHaveClass('tintora-button');
            expect(browse).toHaveAttribute('for', input().id);
            const onClick = vi.fn();
            input().addEventListener('click', onClick);
            await user().click(browse);
            expect(onClick).toHaveBeenCalledTimes(1);
        });

        it('stacks an icon, a title, an "or" line and the button in the zone', () => {
            const { container } = setup();
            const z = zone(container);
            expect(z.querySelector('svg')).toHaveAttribute(
                'aria-hidden',
                'true',
            );
            expect(screen.getByText('Drag and drop files here')).toHaveClass(
                'tintora-fileupload__title',
            );
            expect(
                screen.getByText('or select files from your device'),
            ).toBeInTheDocument();
            expect(z).toContainElement(screen.getByText('Browse files'));
        });

        it('takes the button text and both lines of the zone from props', () => {
            setup({
                browseLabel: 'Escolher',
                dropLabel: 'Solte os ficheiros aqui',
                orLabel: 'ou escolha no dispositivo',
            });
            expect(screen.getByText('Escolher')).toBeInTheDocument();
            expect(
                screen.getByText('Solte os ficheiros aqui'),
            ).toBeInTheDocument();
            expect(
                screen.getByText('ou escolha no dispositivo'),
            ).toBeInTheDocument();
        });

        it('draws the browse button as an outline Button', () => {
            setup();
            expect(screen.getByText('Browse files')).toHaveClass(
                'tintora-button--outline',
            );
        });

        it('passes accept and multiple to the native input', () => {
            setup({ accept: '.pdf,image/*', multiple: true });
            expect(input()).toHaveAttribute('accept', '.pdf,image/*');
            expect(input()).toHaveAttribute('multiple');
        });

        it('is single-file unless multiple is set', () => {
            setup();
            expect(input()).not.toHaveAttribute('multiple');
        });

        it('keeps the consumer className and id', () => {
            const { container } = setup({ className: 'custom', id: 'inv' });
            expect(container.firstChild).toHaveClass(
                'tintora-fileupload',
                'custom',
            );
            expect(input()).toHaveAttribute('id', 'inv');
        });

        it('describes itself with the description, shown at the foot of the zone', () => {
            const { container } = setup({ description: 'PDF, up to 5 MB.' });
            expect(input()).toHaveAccessibleDescription('PDF, up to 5 MB.');
            expect(zone(container)).toContainElement(
                screen.getByText('PDF, up to 5 MB.'),
            );
        });

        it('shows the description under the button when there is no zone', () => {
            const { container } = setup({
                description: 'PDF, up to 5 MB.',
                dropzone: false,
            });
            const hint = screen.getByText('PDF, up to 5 MB.');
            expect(
                container.querySelector('.tintora-fileupload__body'),
            ).not.toContainElement(hint);
            expect(input()).toHaveAccessibleDescription('PDF, up to 5 MB.');
        });

        it('shows the error below the zone, beside the description, and marks the input invalid', () => {
            const { container } = setup({
                description: 'PDF, up to 5 MB.',
                error: 'Attach an invoice.',
            });
            expect(screen.getByText('PDF, up to 5 MB.')).toBeInTheDocument();
            expect(input()).toHaveAttribute('aria-invalid', 'true');
            expect(input()).toHaveAccessibleDescription(
                'PDF, up to 5 MB. Attach an invoice.',
            );
            const error = screen.getByText('Attach an invoice.');
            expect(error).toHaveClass('tintora-textfield__hint--error');
            expect(zone(container)).not.toContainElement(error);
        });

        it('keeps a described-by the consumer passes', () => {
            render(
                <>
                    <p id="extra">Extra</p>
                    <FileUpload
                        label="Invoice"
                        description="Hint"
                        aria-describedby="extra"
                    />
                </>,
            );
            expect(input()).toHaveAccessibleDescription(
                /Hint.*Extra|Extra.*Hint/,
            );
        });

        it('shows a * when required, and the input is required', () => {
            setup({ required: true });
            expect(screen.getByText('*')).toHaveAttribute(
                'aria-hidden',
                'true',
            );
            expect(input()).toBeRequired();
        });

        it('stays out of a surrounding form: its value is cleared after each pick, so it would never validate', () => {
            render(
                <form>
                    <FileUpload label="Invoice" required />
                </form>,
            );
            expect(input().form).toBeNull();
        });

        it('can leave out the drop zone', () => {
            const { container } = setup({ dropzone: false });
            expect(zone(container)).toBeNull();
            expect(input()).toBeInTheDocument();
        });
    });

    describe('picking', () => {
        it('emits a valid selection once, as an array of files', async () => {
            const { onFilesSelected, onFilesRejected } = setup({
                multiple: true,
            });
            const files = [file('a.pdf'), file('b.pdf')];
            await user().upload(input(), files);
            expect(onFilesSelected).toHaveBeenCalledTimes(1);
            expect(onFilesSelected).toHaveBeenCalledWith(files);
            expect(onFilesRejected).not.toHaveBeenCalled();
        });

        it('clears the input so the same file can be picked again', async () => {
            const { onFilesSelected } = setup();
            const f = file();
            await user().upload(input(), f);
            expect(input().value).toBe('');
            await user().upload(input(), f);
            expect(onFilesSelected).toHaveBeenCalledTimes(2);
        });

        it('does nothing for an empty or cancelled selection', () => {
            const { onFilesSelected, onFilesRejected } = setup();
            fireEvent.change(input(), { target: { files: [] } });
            expect(onFilesSelected).not.toHaveBeenCalled();
            expect(onFilesRejected).not.toHaveBeenCalled();
        });

        it('reports a file of the wrong type and does not emit it', async () => {
            const { onFilesSelected, onFilesRejected } = setup({
                accept: 'application/pdf',
            });
            const bad = file('photo.png', 'image/png');
            await user().upload(input(), bad);
            expect(onFilesSelected).not.toHaveBeenCalled();
            expect(onFilesRejected).toHaveBeenCalledTimes(1);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: bad, reason: 'invalid-type' },
            ]);
        });

        it('reports a file over maxSize', async () => {
            const { onFilesRejected } = setup({ maxSize: 5 });
            const big = file('big.pdf', 'application/pdf', 6);
            await user().upload(input(), big);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: big, reason: 'too-large' },
            ]);
        });

        it('reports a zero-byte file', async () => {
            const { onFilesRejected } = setup();
            const empty = file('empty.pdf', 'application/pdf', 0);
            await user().upload(input(), empty);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: empty, reason: 'empty' },
            ]);
        });

        it('in a mixed selection emits the valid files and reports the rest, once each', async () => {
            const { onFilesSelected, onFilesRejected } = setup({
                multiple: true,
                accept: '.pdf',
            });
            const [ok1, bad, ok2] = [
                file('a.pdf'),
                file('b.txt', 'text/plain'),
                file('c.pdf'),
            ];
            await user().upload(input(), [ok1, bad, ok2]);
            expect(onFilesSelected).toHaveBeenCalledTimes(1);
            expect(onFilesSelected).toHaveBeenCalledWith([ok1, ok2]);
            expect(onFilesRejected).toHaveBeenCalledTimes(1);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: bad, reason: 'invalid-type' },
            ]);
        });

        it('applies maxFiles to each selection, not to the total', async () => {
            const { onFilesSelected, onFilesRejected } = setup({
                multiple: true,
                maxFiles: 2,
            });
            const [a, b, c] = [file('a.pdf'), file('b.pdf'), file('c.pdf')];
            await user().upload(input(), [a, b, c]);
            expect(onFilesSelected).toHaveBeenLastCalledWith([a, b]);
            expect(onFilesRejected).toHaveBeenLastCalledWith([
                { file: c, reason: 'too-many' },
            ]);
            await user().upload(input(), [a, b]);
            expect(onFilesSelected).toHaveBeenCalledTimes(2);
            expect(onFilesSelected).toHaveBeenLastCalledWith([a, b]);
            expect(onFilesRejected).toHaveBeenCalledTimes(1);
        });

        it('treats an unknown MIME type as a mismatch for a MIME accept, and a match for its extension', async () => {
            const heic = file('photo.heic', '');
            const first = setup({ accept: 'image/*' });
            await user().upload(input(), heic);
            expect(first.onFilesRejected).toHaveBeenCalledTimes(1);
            first.unmount();
            const second = setup({ accept: 'image/*,.heic' });
            await user().upload(input(), heic);
            expect(second.onFilesSelected).toHaveBeenCalledWith([heic]);
        });

        it('works without callbacks', async () => {
            render(<FileUpload label="Invoice" />);
            await user().upload(input(), file());
            expect(input()).toBeInTheDocument();
        });
    });

    describe('dropping', () => {
        it('validates and emits like the picker', () => {
            const { container, onFilesSelected, onFilesRejected } = setup({
                multiple: true,
                accept: '.pdf',
            });
            const [ok, bad] = [file('a.pdf'), file('b.txt', 'text/plain')];
            drop(zone(container), [ok, bad]);
            expect(onFilesSelected).toHaveBeenCalledTimes(1);
            expect(onFilesSelected).toHaveBeenCalledWith([ok]);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: bad, reason: 'invalid-type' },
            ]);
        });

        it('keeps the first file of a multi-file drop on a single-file field and reports the rest', () => {
            const { container, onFilesSelected, onFilesRejected } = setup();
            const [a, b] = [file('a.pdf'), file('b.pdf')];
            drop(zone(container), [a, b]);
            expect(onFilesSelected).toHaveBeenCalledWith([a]);
            expect(onFilesRejected).toHaveBeenCalledWith([
                { file: b, reason: 'too-many' },
            ]);
        });

        it('stops the browser from opening a dropped file', () => {
            const { container } = setup();
            const over = fireEvent.dragOver(zone(container), {
                dataTransfer: { types: ['Files'] },
            });
            const dropped = drop(zone(container), [file()]);
            expect(over).toBe(false);
            expect(dropped).toBe(false);
        });

        it('ignores a drag that carries no files', () => {
            const { container, onFilesSelected } = setup();
            const types = ['text/plain'];
            fireEvent.dragEnter(zone(container), { dataTransfer: { types } });
            expect(zone(container)).not.toHaveClass(ACTIVE);
            const over = fireEvent.dragOver(zone(container), {
                dataTransfer: { types },
            });
            const dropped = drop(zone(container), [file()], types);
            expect(over).toBe(true);
            expect(dropped).toBe(true);
            expect(onFilesSelected).not.toHaveBeenCalled();
        });

        it('is active from drag enter until the drag leaves, however many children it crosses', () => {
            const { container } = setup();
            const z = zone(container);
            const child = screen.getByText('Browse files');
            const dataTransfer = { types: ['Files'] };
            fireEvent.dragEnter(z, { dataTransfer });
            expect(z).toHaveClass(ACTIVE);
            fireEvent.dragEnter(child, { dataTransfer });
            fireEvent.dragLeave(z, { dataTransfer });
            expect(z).toHaveClass(ACTIVE);
            fireEvent.dragLeave(child, { dataTransfer });
            expect(z).not.toHaveClass(ACTIVE);
        });

        it('stops being active when the files are dropped', () => {
            const { container } = setup();
            const z = zone(container);
            fireEvent.dragEnter(z, { dataTransfer: { types: ['Files'] } });
            drop(z, [file()]);
            expect(z).not.toHaveClass(ACTIVE);
        });

        it('starts counting from zero after a drop, so the next drag can end', () => {
            const { container } = setup();
            const z = zone(container);
            const dataTransfer = { types: ['Files'] };
            fireEvent.dragEnter(z, { dataTransfer });
            fireEvent.dragEnter(screen.getByText('Browse files'), {
                dataTransfer,
            });
            drop(z, [file()]);
            fireEvent.dragEnter(z, { dataTransfer });
            fireEvent.dragLeave(z, { dataTransfer });
            expect(z).not.toHaveClass(ACTIVE);
        });

        it('has no drop handling without the zone', () => {
            const { container, onFilesSelected } = setup({ dropzone: false });
            drop(container.firstChild as HTMLElement, [file()]);
            expect(onFilesSelected).not.toHaveBeenCalled();
        });
    });

    describe('disabled', () => {
        it('disables the input and the browse button, and dims the field', () => {
            const { container } = setup({ disabled: true });
            expect(input()).toBeDisabled();
            expect(screen.getByText('Browse files')).toHaveAttribute(
                'aria-disabled',
                'true',
            );
            expect(container.firstChild).toHaveClass(
                'tintora-textfield--disabled',
            );
        });

        it('emits nothing from the picker', async () => {
            const { onFilesSelected, onFilesRejected } = setup({
                disabled: true,
            });
            await user().upload(input(), file());
            expect(onFilesSelected).not.toHaveBeenCalled();
            expect(onFilesRejected).not.toHaveBeenCalled();
        });

        it('emits nothing from a drop, shows no drag state, and still keeps the browser from opening the file', () => {
            const { container, onFilesSelected, onFilesRejected } = setup({
                disabled: true,
            });
            const z = zone(container);
            fireEvent.dragEnter(z, { dataTransfer: { types: ['Files'] } });
            expect(z).not.toHaveClass(ACTIVE);
            const over = fireEvent.dragOver(z, {
                dataTransfer: { types: ['Files'] },
            });
            const dropped = drop(z, [file()]);
            expect(over).toBe(false);
            expect(dropped).toBe(false);
            expect(onFilesSelected).not.toHaveBeenCalled();
            expect(onFilesRejected).not.toHaveBeenCalled();
        });
    });

    describe('rejection feedback', () => {
        const status = () => screen.getByRole('status');

        it('has a live region from the start, so the first message is announced', () => {
            setup();
            expect(status()).toBeEmptyDOMElement();
        });

        it('lists a message per rejected file, with its name', async () => {
            setup({ accept: '.pdf', multiple: true });
            await user().upload(input(), [file('a.txt'), file('b.md')]);
            expect(status()).toHaveTextContent('a.txt');
            expect(status()).toHaveTextContent('b.md');
            expect(input()).toHaveAccessibleDescription(/a\.txt/);
        });

        it('names the limit in the default messages', async () => {
            setup({ maxSize: 2048, maxFiles: 1, multiple: true });
            await user().upload(input(), [
                file('big.pdf', 'application/pdf', 4096),
                file('a.pdf'),
                file('b.pdf'),
            ]);
            expect(status()).toHaveTextContent(/big\.pdf.*2\s?kB/);
            expect(status()).toHaveTextContent(/b\.pdf.*1 file/);
        });

        it('is replaced by the next selection, and emptied by a clean one', async () => {
            setup({ accept: '.pdf' });
            await user().upload(input(), file('a.txt'));
            expect(status()).toHaveTextContent('a.txt');
            await user().upload(input(), file('b.png'));
            expect(status()).not.toHaveTextContent('a.txt');
            expect(status()).toHaveTextContent('b.png');
            await user().upload(input(), file('c.pdf'));
            expect(status()).toBeEmptyDOMElement();
        });

        it('shows the same messages for a drop', () => {
            const { container } = setup({ accept: '.pdf' });
            drop(zone(container), [file('a.txt', 'text/plain')]);
            expect(status()).toHaveTextContent('a.txt');
        });

        it('takes the text from formatRejection, so it can be translated', async () => {
            const formatRejection = vi.fn(
                ({ file, reason }) => `${reason}: ${file.name}`,
            );
            setup({ accept: '.pdf', formatRejection });
            await user().upload(input(), file('a.txt'));
            expect(status()).toHaveTextContent('invalid-type: a.txt');
        });

        it('keeps the consumer error apart from the live feedback', async () => {
            setup({ accept: '.pdf', error: 'Attach an invoice.' });
            await user().upload(input(), file('a.txt'));
            expect(status()).not.toHaveTextContent('Attach an invoice.');
            expect(input()).toHaveAccessibleDescription(
                /Attach an invoice\..*a\.txt|a\.txt.*Attach an invoice\./s,
            );
        });
    });

    describe('transport', () => {
        it('makes no request and no object URL', async () => {
            const fetchSpy = vi.fn();
            vi.stubGlobal('fetch', fetchSpy);
            const send = vi.spyOn(XMLHttpRequest.prototype, 'send');
            const createObjectURL = vi.fn();
            URL.createObjectURL = createObjectURL;
            const { container } = setup({ multiple: true });
            await user().upload(input(), [file('a.pdf'), file('b.pdf')]);
            drop(zone(container), [file('c.pdf')]);
            expect(fetchSpy).not.toHaveBeenCalled();
            expect(send).not.toHaveBeenCalled();
            expect(createObjectURL).not.toHaveBeenCalled();
            vi.unstubAllGlobals();
        });
    });

    describe('accessibility', () => {
        it('has no violations', async () => {
            const { container } = setup({ description: 'PDF only.' });
            await expectNoA11yViolations(container);
        });

        it('has no violations when required, with an error', async () => {
            const { container } = setup({ required: true, error: 'Missing' });
            await expectNoA11yViolations(container);
        });

        it('has no violations when disabled', async () => {
            const { container } = setup({ disabled: true });
            await expectNoA11yViolations(container);
        });

        it('has no violations with rejection feedback showing', async () => {
            const { container } = setup({ accept: '.pdf' });
            await user().upload(input(), file('a.txt'));
            await expectNoA11yViolations(container);
        });

        it('has no violations without the zone', async () => {
            const { container } = setup({ dropzone: false });
            await expectNoA11yViolations(container);
        });
    });
});
