import { useI18n } from '../i18n/useI18n';

/**
 * Сводка ошибок валидации формы: показывается после attempting расчёта,
 * каждая ошибка — кнопка, переводящая фокус на соответствующее поле.
 */
export function FormErrors({
  errors,
  fieldIds,
}: {
  errors: Partial<Record<string, string>>;
  fieldIds: Record<string, string>;
}) {
  const { t } = useI18n();
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;

  return (
    <div className="form-errors" role="alert">
      <strong>{t.formErrors.title}</strong>
      <ul>
        {entries.map(([field, message]) => (
          <li key={field}>
            <button
              type="button"
              onClick={() => {
                const element = document.getElementById(fieldIds[field] ?? '');
                element?.focus();
                element?.scrollIntoView({ block: 'center' });
              }}
            >
              {message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}