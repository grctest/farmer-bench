import {
  MetricGauge,
  RiskBadge,
  StatusCard,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import {
  backupBadges,
  LOW_FUEL_PCT,
  type OutageRisk,
  outageRisk,
  type PowerAlert,
  type PowerAsset,
  type PowerSummary,
  powerAlerts,
  powerAssets,
  powerSummary,
} from '@/game/power-plan';

const MUTED = 'text-muted-foreground';
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

const RISK_LEVEL: Record<OutageRisk, 'low' | 'medium' | 'high'> = {
  ok: 'low',
  watch: 'medium',
  risk: 'high',
};

const SEVERITY_LEVEL: Record<
  string,
  'info' | 'low' | 'medium' | 'high' | 'critical'
> = {
  low: 'low',
  info: 'info',
  medium: 'medium',
  warning: 'medium',
  high: 'high',
  critical: 'critical',
  severe: 'critical',
  urgent: 'critical',
};

function severityLevel(severity: string | undefined) {
  if (severity === undefined) return 'info' as const;
  return SEVERITY_LEVEL[severity.trim().toLowerCase()] ?? ('info' as const);
}

function riskLine(
  risk: OutageRisk,
  summary: PowerSummary,
  alerts: readonly PowerAlert[],
): string {
  const highAlert = alerts.some(
    (alert) =>
      severityLevel(alert.severity) === 'high' ||
      severityLevel(alert.severity) === 'critical',
  );
  if (risk === 'risk') {
    return highAlert
      ? 'A high-severity power alert is open; check the alerts below before the next night run.'
      : 'Fuel on hand is a small share of reported tank capacity; refuel before an outage strands automation.';
  }
  if (risk === 'watch') {
    if (summary.fuelPct !== undefined && summary.fuelPct < LOW_FUEL_PCT) {
      return `Fuel reserve is under ${LOW_FUEL_PCT}% of reported tank capacity; plan a refuel.`;
    }
    return 'Power assets are reported but no backup generator or transfer switch is, so an outage has nothing to fall back on.';
  }
  return summary.fuelPct === undefined
    ? 'No fuel reserve or backup gap is reported; outage risk cannot be assessed further.'
    : 'Fuel reserve and backup look adequate for the reported load.';
}

function fuelTone(pct: number): 'success' | 'warning' | 'danger' {
  return pct < LOW_FUEL_PCT ? 'danger' : pct < 50 ? 'warning' : 'success';
}

function AssetRow({ asset }: { asset: PowerAsset }) {
  return (
    <tr className="border-b border-border/50">
      <th scope="row" className="py-1 text-left font-mono font-normal">
        {asset.id}
      </th>
      <td className="py-1">{asset.kind}</td>
      <td className="py-1 text-right">
        {asset.kw === undefined ? '–' : `${asset.kw} kW`}
      </td>
      <td className="py-1 text-right">
        {asset.fuelL === undefined ? '–' : `${asset.fuelL} L`}
      </td>
      <td className="py-1 text-right">
        {asset.fuelCapacityL === undefined ? '–' : `${asset.fuelCapacityL} L`}
      </td>
      <td className="py-1">
        {asset.status === undefined ? '–' : asset.status}
      </td>
      <td className="py-1">
        <span className="flex flex-wrap gap-1">
          {asset.winterDiesel === true ? (
            <Badge variant="outline">winter diesel</Badge>
          ) : null}
          {asset.backup === true ? (
            <Badge variant="outline">backup</Badge>
          ) : null}
        </span>
      </td>
    </tr>
  );
}

export function PowerPanel({
  machines,
  records,
}: {
  machines: readonly unknown[];
  records: readonly unknown[];
}) {
  const assets = powerAssets(machines, records);
  const summary = powerSummary(assets);
  const alerts = powerAlerts(records);
  const recordBackups = backupBadges(records);
  const assetBackups = assets
    .filter((asset) => asset.backup === true)
    .map((asset) => asset.id);
  const backups = [...new Set([...recordBackups, ...assetBackups])];
  const risk = outageRisk(summary, alerts);
  const empty =
    assets.length === 0 &&
    alerts.length === 0 &&
    backups.length === 0 &&
    summary.totalKw === undefined &&
    summary.fuelL === undefined;

  return (
    <StatusCard
      title="Power & outage"
      status={empty ? 'no data' : `${assets.length} power assets`}
      tone={
        empty
          ? 'muted'
          : risk === 'risk'
            ? 'danger'
            : risk === 'watch'
              ? 'warning'
              : 'success'
      }
      hint={
        summary.fuelPct === undefined
          ? undefined
          : 'Fuel reserve is an estimate: fuel on hand divided by reported tank capacity.'
      }
    >
      {empty ? (
        <p className={`text-xs ${MUTED}`}>
          No power, fuel, generator, backup or outage records reported.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={MUTED}>Installed power</span>
            <span className="font-medium tabular-nums">
              {summary.totalKw === undefined
                ? 'not reported'
                : `${summary.totalKw} kW`}
            </span>
            <span className={MUTED}>· Fuel on hand</span>
            <span className="font-medium tabular-nums">
              {summary.fuelL === undefined
                ? 'not reported'
                : `${summary.fuelL} L`}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <RiskBadge level={RISK_LEVEL[risk]} />
              <span className="uppercase tracking-wide">outage {risk}</span>
            </span>
          </div>

          <p className={`text-xs ${MUTED}`}>
            {riskLine(risk, summary, alerts)}
          </p>

          {summary.fuelPct === undefined ? null : (
            <MetricGauge
              label="Fuel reserve (est.)"
              value={summary.fuelPct}
              tone={fuelTone(summary.fuelPct)}
            />
          )}

          <div>
            <h4 className={HEADING}>Backup & transfer</h4>
            {backups.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No backup, standby or transfer-switch assets reported.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {backups.map((id) => (
                  <Badge key={id} variant="outline" className="gap-1">
                    <span className="font-mono">{id}</span>
                    <span className={MUTED}>backup</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className={HEADING}>Assets ({assets.length})</h4>
            {assets.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No machines or records report power, fuel, tank or switch
                fields.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="sr-only">
                    Power assets with reported load, fuel, tank, status and
                    flags
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Asset
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Kind
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        kW
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Fuel
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Tank
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Status
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Flags
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((asset) => (
                      <AssetRow key={asset.id} asset={asset} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h4 className={HEADING}>Alerts ({alerts.length})</h4>
            {alerts.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No power, outage, generator, fuel or electric alerts reported.
              </p>
            ) : (
              <ul className="space-y-1">
                {alerts.map((alert) => (
                  <li key={alert.id} className="text-xs">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <RiskBadge level={severityLevel(alert.severity)} />
                      <span className="font-mono">{alert.id}</span>
                      {alert.code === undefined ? null : (
                        <Badge variant="outline">{alert.code}</Badge>
                      )}
                    </div>
                    <p className={MUTED}>{alert.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </StatusCard>
  );
}
