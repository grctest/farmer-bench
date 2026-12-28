import { match } from 'ts-pattern';
import { money, titleCase } from '@/lib/format';
import {
  MetricGauge,
  PublishedValue,
  RiskBadge,
  StatusCard,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  backupBadges,
  GENERATOR_LOW_RESERVE_NIGHTS,
  LOW_FUEL_PCT,
  type OutageRisk,
  outageRisk,
  type PowerAlert,
  type PowerAsset,
  type PowerSeamReadout,
  type PowerSummary,
  powerAlerts,
  powerAssets,
  powerSeamReadout,
  powerSummary,
} from '@/game/power-plan';

// @lat: [[web-client#Web client#Components#Power panel]]
/** Minimal guided-action shape the power card needs to offer a verb. */
export interface PowerVerbAction {
  readonly id: string;
  readonly label: string;
  readonly toolName: string;
  readonly available: boolean;
  readonly reason?: string;
  readonly description?: string;
}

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
  return match(risk)
    .with('risk', () =>
      highAlert
        ? 'A high-severity power alert is open; check the alerts below before the next night run.'
        : 'Fuel on hand is a small share of reported tank capacity; refuel before an outage strands automation.',
    )
    .with('watch', () => {
      if (summary.fuelPct !== undefined && summary.fuelPct < LOW_FUEL_PCT) {
        return `Fuel reserve is under ${LOW_FUEL_PCT}% of reported tank capacity; plan a refuel.`;
      }
      return 'Power assets are reported but no backup generator or transfer switch is, so an outage has nothing to fall back on.';
    })
    .otherwise(() =>
      summary.fuelPct === undefined
        ? 'No fuel reserve or backup gap is reported; outage risk cannot be assessed further.'
        : 'Fuel reserve and backup look adequate for the reported load.',
    );
}

function fuelTone(pct: number): 'success' | 'warning' | 'danger' {
  return pct < LOW_FUEL_PCT ? 'danger' : pct < 50 ? 'warning' : 'success';
}

function AssetRow({ asset }: { asset: PowerAsset }) {
  return (
    <tr className="border-b border-border/50">
      <th scope="row" className="py-1 text-left font-normal">
        <span title={asset.id}>{asset.label ?? asset.id}</span>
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

function PowerSeamBlock({
  seam,
  actions,
  onOpenAction,
}: {
  seam: PowerSeamReadout | undefined;
  actions?: readonly PowerVerbAction[];
  onOpenAction?: (id: string) => void;
}) {
  if (seam === undefined) {
    return (
      <div>
        <h4 className={HEADING}>Grid &amp; backup</h4>
        <p className={`text-xs ${MUTED}`}>
          Not published - this observation carries no power seam (grid state,
          outage days, generator fuel or reserve hours). The machine records
          below are all that is reported.
        </p>
      </div>
    );
  }
  const refuel = actions?.find(
    (action) => action.toolName === 'refuel_generator',
  );
  const reportOutage = actions?.find(
    (action) => action.toolName === 'report_grid_outage',
  );
  const nights = seam.nightsLeft;
  const gaugeMax =
    nights === undefined
      ? GENERATOR_LOW_RESERVE_NIGHTS * 2
      : Math.max(GENERATOR_LOW_RESERVE_NIGHTS * 2, Math.ceil(nights));
  return (
    <div className="space-y-1">
      <h4 className={HEADING}>Grid &amp; backup</h4>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <RiskBadge level={seam.gridUp ? 'low' : 'high'} />
        <span className="font-medium">
          {seam.gridUp ? 'Grid up' : 'Grid DOWN'}
        </span>
        {seam.cause === undefined ? null : (
          <Badge variant="outline">{seam.cause}</Badge>
        )}
        <span className={MUTED}>
          {seam.gridUp
            ? 'no outage reported'
            : `${seam.outageDaysRemaining} day(s) remaining`}
        </span>
      </div>
      {seam.gridUp ||
      (seam.outageNights === undefined &&
        seam.outageFuelUsedL === undefined &&
        seam.outageFuelCostCents === undefined) ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Accrued outage cost:{' '}
          {seam.outageNights === undefined
            ? 'nights not published'
            : `${seam.outageNights} night${
                seam.outageNights === 1 ? '' : 's'
              } carried`}
          {seam.outageFuelUsedL === undefined
            ? ''
            : ` · ${seam.outageFuelUsedL} L fuel`}
          {seam.outageFuelCostCents === undefined
            ? ''
            : ` · ${money(seam.outageFuelCostCents)}`}
          .
        </p>
      )}
      {seam.maxOutageDays === undefined &&
      seam.reportAgainExtends !== false ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          {seam.maxOutageDays === undefined
            ? ''
            : `Outages are capped at ${seam.maxOutageDays} days. `}
          {seam.reportAgainExtends === false
            ? 'Reporting an outage again while the grid is down is refused and does not extend it; the extend flag is the only way to add days.'
            : ''}
        </p>
      )}
      {seam.lastOutage === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Last outage restored on day {seam.lastOutage.endedDay} (
          {seam.lastOutage.cause}): {seam.lastOutage.nights} night
          {seam.lastOutage.nights === 1 ? '' : 's'},{' '}
          {seam.lastOutage.generatorFuelUsedL} L generator fuel
          {seam.lastOutage.fuelCostCents > 0
            ? ` · ${money(seam.lastOutage.fuelCostCents)}`
            : ''}
          .
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs tabular-nums">
        <dt className={MUTED}>Generator fuel (engine)</dt>
        <dd className="text-right">
          {seam.generatorFuelL === undefined
            ? 'Not published'
            : `${seam.generatorFuelL} L`}
        </dd>
        <dt className={MUTED}>Generator capacity</dt>
        <dd className="text-right">
          {seam.generatorKw === undefined
            ? 'Not published'
            : `${seam.generatorKw} kW`}
        </dd>
        <dt className={MUTED}>Automation load</dt>
        <dd className="text-right">{seam.installedAutomationLoadKw} kW</dd>
        {seam.generatorKw === undefined ? null : (
          <>
            <dt className={MUTED}>Covered load (est.)</dt>
            <dd className="text-right">
              {Math.min(
                seam.generatorKw,
                seam.installedAutomationLoadKw,
              )}{' '}
              of {seam.installedAutomationLoadKw} kW
            </dd>
          </>
        )}
        <dt className={MUTED}>Reserve at this load (est.)</dt>
        <dd className="text-right">
          <PublishedValue value={seam.generatorReserveHours} unit="h" />
        </dd>
        <dt className={MUTED}>Transfer switch</dt>
        <dd className="text-right">
          {seam.autoTransfer === undefined
            ? 'Not published'
            : seam.autoTransfer
              ? 'installed'
              : 'none'}
        </dd>
      </dl>
      {seam.exportMeterKwh === undefined ? null : (
        <div className="space-y-1">
          <h4 className={HEADING}>Grid export</h4>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs tabular-nums">
            <dt className={MUTED}>Metered export</dt>
            <dd
              className="text-right"
              aria-label={`Metered export ${seam.exportMeterKwh} kilowatt hours`}
            >
              {seam.exportMeterKwh} kWh
            </dd>
            <dt className={MUTED}>Export tariff</dt>
            <dd className="text-right">
              {seam.exportTariffCentsPerKwh === undefined
                ? 'Not published'
                : `${seam.exportTariffCentsPerKwh}¢/kWh`}
            </dd>
            <dt className={MUTED}>Credit due</dt>
            <dd className="text-right">
              {seam.exportCreditCents === undefined
                ? 'Not published'
                : money(seam.exportCreditCents)}
            </dd>
            {seam.exportedKwh === undefined ? null : (
              <>
                <dt className={MUTED}>Settled this year</dt>
                <dd className="text-right">{seam.exportedKwh} kWh</dd>
              </>
            )}
            {seam.exportCreditTotalCents === undefined ? null : (
              <>
                <dt className={MUTED}>Export credit paid</dt>
                <dd className="text-right">
                  {money(seam.exportCreditTotalCents)}
                </dd>
              </>
            )}
          </dl>
          {seam.exportGridDown === true ? (
            <p className="text-xs text-destructive">
              Grid down: the meter cannot settle until supply returns.
            </p>
          ) : null}
          <p className="text-xs" role="status" aria-live="polite">
            {seam.exportCreditCents === undefined
              ? 'Exported power value is not published yet.'
              : `Your exported power is worth ${money(seam.exportCreditCents)}.`}
          </p>
        </div>
      )}
      {seam.generatorKw === undefined ||
      seam.installedAutomationLoadKw <= seam.generatorKw ? null : (
        <p className="text-xs text-destructive">
          Automation load {seam.installedAutomationLoadKw} kW exceeds the
          generator&apos;s {seam.generatorKw} kW; the excess draws nothing on
          backup and those machines stop.
        </p>
      )}
      <p className={`text-[11px] ${MUTED}`}>
        The generator makes electricity; the transfer switch moves the load to
        it. The switch itself produces nothing - the machines above are what
        keep running.
      </p>
      {nights === undefined ? (
        <p className={`text-xs ${MUTED}`}>
          Nights of backup: Not published - the power seam does not report
          reserve hours.
        </p>
      ) : nights === 0 ? (
        <p className="text-xs text-destructive">
          Nights of backup: 0 - under a tenth of a night at the reported load.
        </p>
      ) : (
        <MetricGauge
          label="Backup reserve"
          value={nights}
          max={gaugeMax}
          unit=" nights"
          tone={
            seam.lowReserve
              ? 'danger'
              : nights < GENERATOR_LOW_RESERVE_NIGHTS * 2
                ? 'warning'
                : 'success'
          }
          target={GENERATOR_LOW_RESERVE_NIGHTS}
          estimate
        />
      )}
      <div>
        <p className={MUTED}>Automation paused by power</p>
        {seam.pausedAutomation.length === 0 ? (
          <p className="text-xs">
            None - every serviced automation asset has usable power.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {seam.pausedAutomation.map((asset) => (
              <li key={asset.assetId}>
                <Badge
                  variant="destructive"
                  className="gap-1"
                  title={
                    asset.reason === undefined
                      ? asset.assetId
                      : `${asset.assetId} · ${asset.reason}`
                  }
                >
                  <span>{titleCase(asset.kind)}</span>
                  <span className="tabular-nums">{asset.loadKw} kW</span>
                  {asset.reason === undefined ? null : (
                    <span className="opacity-80">{asset.reason}</span>
                  )}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      {seam.criticalLoads === undefined ? null : (
        <div>
          <p className={MUTED}>Critical loads on the generator</p>
          <ul className="flex flex-wrap gap-1.5">
            {seam.criticalLoads.map((asset) => (
              <li key={asset.assetId}>
                <Badge
                  variant={asset.powered === false ? 'destructive' : 'outline'}
                  className="gap-1"
                  title={asset.label}
                >
                  <span>{titleCase(asset.kind)}</span>
                  <span className="tabular-nums">{asset.powerKw} kW</span>
                  {asset.ruleBound ? (
                    <span className="opacity-80">rule</span>
                  ) : null}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {refuel === undefined && reportOutage === undefined ? null : (
        <>
          <div className="flex flex-wrap gap-2">
            {refuel === undefined || onOpenAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                disabled={!refuel.available}
                title={refuel.reason ?? refuel.description}
                onClick={() => onOpenAction(refuel.id)}
              >
                Refuel generator
              </Button>
            )}
            {reportOutage === undefined || onOpenAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                disabled={!reportOutage.available}
                title={reportOutage.reason ?? reportOutage.description}
                onClick={() => onOpenAction(reportOutage.id)}
              >
                Report outage
              </Button>
            )}
          </div>
          {refuel !== undefined && !refuel.available ? (
            <p className={`text-[11px] ${MUTED}`}>
              Refuel unavailable:{' '}
              {refuel.reason ?? 'no reason published for this session.'}
            </p>
          ) : null}
          {reportOutage !== undefined && !reportOutage.available ? (
            <p className={`text-[11px] ${MUTED}`}>
              Outage report unavailable:{' '}
              {reportOutage.reason ?? 'no reason published for this session.'}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

export function PowerPanel({
  machines,
  records,
  powerSeam,
  actions,
  onOpenAction,
}: {
  machines: readonly unknown[];
  records: readonly unknown[];
  /** The observation's authoritative power seam, when one is published. */
  powerSeam?: unknown;
  actions?: readonly PowerVerbAction[];
  onOpenAction?: (id: string) => void;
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
  const seam = powerSeamReadout(powerSeam);
  const fuelExhausted = assets.filter((asset) => asset.fuelL === 0);
  const failedAssets = assets.filter(
    (asset) =>
      asset.status !== undefined &&
      /fail|out.?of.?service|breakdown|broken|grounded/i.test(asset.status),
  );
  const empty =
    assets.length === 0 &&
    alerts.length === 0 &&
    backups.length === 0 &&
    summary.totalKw === undefined &&
    summary.fuelL === undefined &&
    seam === undefined;

  return (
    <StatusCard
      title="Power & backup"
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
          <PowerSeamBlock
            seam={seam}
            {...(actions === undefined ? {} : { actions })}
            {...(onOpenAction === undefined ? {} : { onOpenAction })}
          />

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
            <p className={`mb-1 text-[11px] ${MUTED}`}>
              The generator makes the power; the transfer switch decides whether
              it reaches the farm. A generator without a transfer switch cannot
              carry the load, and a switch without a generator has nothing to
              switch to.
            </p>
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

          {fuelExhausted.length === 0 && failedAssets.length === 0 ? null : (
            <div className="space-y-1.5">
              {fuelExhausted.length === 0 ? null : (
                <div className="rounded border border-destructive/40 p-2 text-xs">
                  <p className="font-medium">Fuel exhaustion</p>
                  <p className={`text-[11px] ${MUTED}`}>
                    {fuelExhausted
                      .map((asset) => asset.label ?? asset.id)
                      .join(', ')}{' '}
                    reported 0 L of fuel on hand. Next: refuel the tank before
                    the next outage.
                  </p>
                </div>
              )}
              {failedAssets.length === 0 ? null : (
                <div className="rounded border border-destructive/40 p-2 text-xs">
                  <p className="font-medium">Generator failure</p>
                  <ul className={`space-y-0.5 text-[11px] ${MUTED}`}>
                    {failedAssets.map((asset) => (
                      <li key={asset.id}>
                        {asset.label ?? asset.id}: {asset.status}
                      </li>
                    ))}
                  </ul>
                  <p className={`text-[11px] ${MUTED}`}>
                    Next: repair or replace the failed unit before the next
                    outage.
                  </p>
                </div>
              )}
            </div>
          )}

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
