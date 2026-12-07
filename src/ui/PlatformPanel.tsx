import { useI18n } from '../i18n/useI18n';
import type { PlatformRecommendation } from '../calc/platform';
import { gb, num, nvme } from './format';

export function PlatformPanel({
  platform,
  compact = false,
}: {
  platform: PlatformRecommendation;
  compact?: boolean;
}) {
  const { locale, t } = useI18n();
  return (
    <section className={compact ? 'platform platform--compact' : 'platform'} aria-label={t.platform.title}>
      <h3>{t.platform.title}</h3>
      <dl className="platform-grid">
        <div>
          <dt>{t.labels.cpu}</dt>
          <dd>
            <strong>{platform.cpu.name}</strong>
            <span>{t.platform.coresWatts(platform.cpu.cores, platform.cpu.pcie_lanes, platform.cpu.tdp_w)}</span>
          </dd>
        </div>
        <div>
          <dt>{t.labels.ram}</dt>
          <dd>
            <strong>{gb(platform.ramGb, locale)}</strong>
            <span>{platform.ramNote}</span>
          </dd>
        </div>
        <div>
          <dt>{t.labels.nvme}</dt>
          <dd>
            <strong>{nvme(platform.nvmeGb, locale)}</strong>
            <span>{platform.nvmeNote}</span>
          </dd>
        </div>
        <div>
          <dt>{t.labels.psu}</dt>
          <dd>
            <strong>{num(platform.psuW, 0, locale)} {t.units.w}</strong>
            <span>{platform.psuNote}</span>
          </dd>
        </div>
        <div>
          <dt>{t.labels.cooling}</dt>
          <dd>
            <strong>{platform.cooling}</strong>
            <span>{platform.coolingNote}</span>
          </dd>
        </div>
        <div>
          <dt>{t.platform.pcieLabel}</dt>
          <dd>
            <strong>{t.platform.lanesCores(platform.requiredPcieLanes, platform.coresMin)}</strong>
            <span>{platform.cpuNote}</span>
          </dd>
        </div>
      </dl>
      {platform.warnings.length > 0 ? (
        <ul className="warnings" aria-label={t.platform.warningsAria}>
          {platform.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}