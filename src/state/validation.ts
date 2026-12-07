import type { Catalog, Model } from '../data/types';
import { ru, type Dict } from '../i18n/index';
import type { ModeAForm, ModeBForm } from './forms';

export interface ValidationResult {
  errors: Partial<Record<string, string>>;
  warnings: Partial<Record<string, string>>;
  valid: boolean;
}

export function isBlank(value: number | ''): boolean {
  return value === '' || value === null || value === undefined || Number.isNaN(value);
}

export function isInteger(value: number): boolean {
  return Number.isFinite(value) && Number.isInteger(value);
}

export function validateCommonNumber(
  value: number | '',
  field: string,
  min: number,
  max: number,
  errors: Partial<Record<string, string>>,
  dict: Dict = ru,
): void {
  if (isBlank(value)) {
    errors[field] = dict.validation.required;
    return;
  }
  if (!isInteger(Number(value))) {
    errors[field] = dict.validation.integer;
    return;
  }
  const number = Number(value);
  if (number < min || number > max) errors[field] = dict.validation.required;
}

export function validateModeA(form: ModeAForm, catalog: Catalog, dict: Dict = ru): ValidationResult {
  const errors: Partial<Record<string, string>> = {};
  const warnings: Partial<Record<string, string>> = {};

  if (!form.gpuId) errors.gpuId = dict.validation.gpuRequired;
  else if (!catalog.gpus.some((gpu) => gpu.id === form.gpuId)) errors.gpuId = dict.validation.gpuRequired;

  if (isBlank(form.gpuCount)) errors.gpuCount = dict.validation.required;
  else if (!isInteger(Number(form.gpuCount)) || Number(form.gpuCount) < 1 || Number(form.gpuCount) > 8) {
    errors.gpuCount = dict.validation.gpuCount;
  }

  if (isBlank(form.context)) errors.context = dict.validation.required;
  else if (!isInteger(Number(form.context)) || Number(form.context) < 1 || Number(form.context) > 1_048_576) {
    errors.context = dict.validation.contextRange;
  } else if (Number(form.context) < 512) {
    warnings.context = dict.validation.contextSmall;
  }

  if (isBlank(form.users)) errors.users = dict.validation.required;
  else if (!isInteger(Number(form.users)) || Number(form.users) < 1 || Number(form.users) > 10_000) {
    errors.users = dict.validation.usersRange;
  } else if (Number(form.users) > 1_000) {
    warnings.users = dict.validation.usersLarge;
  }

  if (isBlank(form.images)) errors.images = dict.validation.required;
  else if (!isInteger(Number(form.images)) || Number(form.images) < 0 || Number(form.images) > 32) {
    errors.images = dict.validation.imagesRange;
  }

  // Системная RAM необязательна: пустое значение — offload не гейтится.
  if (!isBlank(form.systemRamGb)) {
    if (!isInteger(Number(form.systemRamGb)) || Number(form.systemRamGb) < 4 || Number(form.systemRamGb) > 2048) {
      errors.systemRamGb = dict.validation.ramRange;
    }
  }

  if (!isBlank(form.targetToks)) {
    if (!isInteger(Number(form.targetToks)) || Number(form.targetToks) < 1 || Number(form.targetToks) > 1_000) {
      errors.targetToks = dict.validation.targetRange;
    }
  }

  if (!isBlank(form.utilTarget)) {
    const util = Number(form.utilTarget);
    if (!Number.isFinite(util) || util < 0.8 || util > 0.95) errors.utilTarget = dict.validation.utilRange;
  }

  if (!catalog.quantizations.some((quant) => quant.id === form.quantId)) {
    errors.quantId = dict.validation.quantRequired;
  }
  if (!catalog.engines.some((engine) => engine.id === form.engineId)) {
    errors.engineId = dict.validation.engineRequired;
  }

  return { errors, warnings, valid: Object.keys(errors).length === 0 };
}

export function validateModeB(
  form: ModeBForm,
  catalog: Catalog,
  model: Model | undefined,
  dict: Dict = ru,
): ValidationResult {
  const errors: Partial<Record<string, string>> = {};
  const warnings: Partial<Record<string, string>> = {};

  if (!form.modelId) errors.modelId = dict.validation.modelRequired;
  else if (!model) errors.modelId = dict.validation.modelRequired;
  else if (model.is_draft) errors.modelId = dict.validation.modelDraft;

  if (isBlank(form.context)) errors.context = dict.validation.required;
  else if (!isInteger(Number(form.context)) || Number(form.context) < 1 || Number(form.context) > 1_048_576) {
    errors.context = dict.validation.contextRange;
  } else if (model && Number(form.context) > model.max_context) {
    errors.context = dict.validation.contextOverMax(model.max_context);
  } else if (Number(form.context) < 512) {
    warnings.context = dict.validation.contextSmall;
  }

  if (isBlank(form.users)) errors.users = dict.validation.required;
  else if (!isInteger(Number(form.users)) || Number(form.users) < 1 || Number(form.users) > 10_000) {
    errors.users = dict.validation.usersRange;
  } else if (Number(form.users) > 1_000) {
    warnings.users = dict.validation.usersLarge;
  }

  if (isBlank(form.images)) errors.images = dict.validation.required;
  else if (!isInteger(Number(form.images)) || Number(form.images) < 0 || Number(form.images) > 32) {
    errors.images = dict.validation.imagesRange;
  }

  // Системная RAM необязательна: пустое значение — offload не гейтится.
  if (!isBlank(form.systemRamGb)) {
    if (!isInteger(Number(form.systemRamGb)) || Number(form.systemRamGb) < 4 || Number(form.systemRamGb) > 2048) {
      errors.systemRamGb = dict.validation.ramRange;
    }
  }

  if (isBlank(form.targetToks)) errors.targetToks = dict.validation.required;
  else if (!isInteger(Number(form.targetToks)) || Number(form.targetToks) < 1 || Number(form.targetToks) > 1_000) {
    errors.targetToks = dict.validation.targetRange;
  }

  if (!catalog.quantizations.some((quant) => quant.id === form.quantId)) {
    errors.quantId = dict.validation.quantRequired;
  }

  return { errors, warnings, valid: Object.keys(errors).length === 0 };
}
