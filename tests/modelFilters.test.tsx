// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { weightsGb } from '../src/calc/core';
import { getModelsGuides } from '../src/content/models';
import { useAppStore } from '../src/state/store';
import { ModelsPanel } from '../src/ui/help/ModelsPanel';
import { inSpeedRange, inVramRange } from '../src/ui/help/modelFilters';
import { catalog } from './fixtures';

function renderPanel() {
  useAppStore.setState({ catalog, status: 'ready', locale: 'ru' });
  return render(<ModelsPanel onClose={() => undefined} />);
}

function group(name: string): HTMLElement {
  return screen.getByRole('group', { name });
}

describe('фильтры каталога моделей', () => {
  afterEach(cleanup);

  it('67. Границы диапазонов VRAM и активных параметров', () => {
    expect(inVramRange(7.9, 's')).toBe(true);
    expect(inVramRange(8, 's')).toBe(false);
    expect(inVramRange(8, 'm')).toBe(true);
    expect(inVramRange(15.9, 'm')).toBe(true);
    expect(inVramRange(16, 'm')).toBe(false);
    expect(inVramRange(16, 'l')).toBe(true);
    expect(inVramRange(31.9, 'l')).toBe(true);
    expect(inVramRange(32, 'l')).toBe(false);
    expect(inVramRange(32, 'xl')).toBe(true);
    expect(inVramRange(null, 's')).toBe(false);
    expect(inVramRange(999, 'all')).toBe(true);

    expect(inSpeedRange(8, 'fast')).toBe(true);
    expect(inSpeedRange(8.1, 'fast')).toBe(false);
    expect(inSpeedRange(8.1, 'mid')).toBe(true);
    expect(inSpeedRange(32, 'mid')).toBe(true);
    expect(inSpeedRange(32.1, 'mid')).toBe(false);
    expect(inSpeedRange(32.1, 'slow')).toBe(true);
    expect(inSpeedRange(1, 'all')).toBe(true);
  });

  it('68. ModelsPanel: чипы VRAM и скорости фильтруют список карточек', () => {
    renderPanel();
    const q4 = catalog.quantizations.find((item) => item.id === 'q4_k_m')!;
    const guides = getModelsGuides('ru');
    const byId = new Map(catalog.models.map((model) => [model.id, model]));
    const rows = guides
      .map((guide) => ({ guide, model: byId.get(guide.id)! }))
      .filter((row) => row.model);

    const cards = () => document.querySelectorAll('.models-list .model-card').length;
    expect(cards()).toBe(rows.length);

    const vramGroup = group('Фильтр по VRAM весов Q4');
    fireEvent.click(within(vramGroup).getByRole('button', { name: 'до 8 ГБ' }));
    const expectedS = rows.filter((row) => inVramRange(weightsGb(row.model, q4), 's')).length;
    expect(cards()).toBe(expectedS);
    expect(expectedS).toBeGreaterThan(0);
    expect(expectedS).toBeLessThan(rows.length);

    // Комбинация с медленной скоростью: в каталоге таких моделей нет → пустое состояние.
    const speedGroup = group('Фильтр по скорости (активные параметры)');
    fireEvent.click(within(speedGroup).getByRole('button', { name: 'медленная · > 32B act' }));
    const expectedCombo = rows.filter(
      (row) => weightsGb(row.model, q4) < 8 && inSpeedRange(row.model.params_active_b, 'slow'),
    ).length;
    expect(cards()).toBe(expectedCombo);
    if (expectedCombo === 0) {
      expect(screen.getByRole('status')).toBeTruthy();
    }

    // Снятие VRAM-фильтра возвращает список под скорость.
    fireEvent.click(within(vramGroup).getByRole('button', { name: 'Любая' }));
    const expectedSpeedOnly = rows.filter((row) => inSpeedRange(row.model.params_active_b, 'slow')).length;
    expect(cards()).toBe(expectedSpeedOnly);
    expect(expectedSpeedOnly).toBeGreaterThan(0);
  });

  it('69. Пустое состояние при несовместимой комбинации (эмбеддинги + от 32 ГБ)', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Эмбеддинги' }));
    fireEvent.click(within(group('Фильтр по VRAM весов Q4')).getByRole('button', { name: 'от 32 ГБ' }));
    expect(document.querySelectorAll('.models-list .model-card').length).toBe(0);
    expect(screen.getByText('Нет моделей под выбранный фильтр')).toBeTruthy();
  });
});
