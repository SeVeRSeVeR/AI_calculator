// @vitest-environment jsdom
import { type ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConfirmDialog } from '../src/ui/ConfirmDialog';

function renderDialog(overrides: Partial<ComponentProps<typeof ConfirmDialog>> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      title="Сбросить всё"
      message="Сбросить все параметры и сохранённое состояние?"
      confirmLabel="Сбросить"
      cancelLabel="Отмена"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...overrides}
    />,
  );
  return { onConfirm, onCancel };
}

function overlayOf(dialog: HTMLElement): HTMLElement {
  return dialog.parentElement as HTMLElement;
}

describe('модальное подтверждение сброса', () => {
  afterEach(cleanup);

  it('50. Фокус на отмене при монтировании; кнопки вызывают коллбэки', () => {
    const { onConfirm, onCancel } = renderDialog();
    expect(document.activeElement?.textContent).toBe('Отмена');
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('51. Escape и клик по подложке отменяют; drag-выделение текста — нет', () => {
    const first = renderDialog();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(first.onCancel).toHaveBeenCalledTimes(1);

    const second = renderDialog();
    const overlay = overlayOf(screen.getAllByRole('alertdialog').pop() as HTMLElement);
    const inner = screen.getAllByRole('alertdialog').pop() as HTMLElement;
    fireEvent.mouseDown(inner); // выделение начато внутри диалога
    fireEvent.click(overlay); // отпущено на подложке — отменять нельзя
    expect(second.onCancel).not.toHaveBeenCalled();
    fireEvent.mouseDown(overlay); // чистый клик по подложке
    fireEvent.click(overlay);
    expect(second.onCancel).toHaveBeenCalledTimes(1);
  });

  it('52. Focus trap: Tab и Shift+Tab зациклены между кнопками диалога', () => {
    renderDialog();
    const [cancel, confirm] = screen.getAllByRole('button') as HTMLElement[];
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
  });

  it('53. Блокировка прокрутки фона: hidden при открытии, восстановление при закрытии', () => {
    const previous = document.body.style.overflow;
    renderDialog();
    expect(document.body.style.overflow).toBe('hidden');
    cleanup();
    expect(document.body.style.overflow).toBe(previous);
  });
});