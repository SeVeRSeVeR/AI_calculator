import { useI18n } from '../i18n/useI18n';

export function Disclaimer() {
  const { t } = useI18n();
  return (
    <p className="disclaimer" role="note">
      <span aria-hidden="true">⚠</span> {t.disclaimer}
    </p>
  );
}