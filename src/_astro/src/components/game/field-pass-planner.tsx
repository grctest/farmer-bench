import { isDefined } from 'remeda';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  type CoverMixCredit,
  coverMixCredit,
  type StoneSurvey,
  stoneSurvey,
  type WeedPassPlan,
  weedPassPlan,
} from '@/game/field-ops-plan';
import { fieldEntityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';

// @lat: [[web-client#Web client#Components#Field pass planner]]
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

function Meter({
  label,
  value,
  ceiling,
}: {
  label: string;
  value: number;
  ceiling: number;
}) {
  const max = Math.max(value, ceiling) * 1.2 || 1;
  const over = value > ceiling;
  return (
    <div className="space-y-0.5">
      <div className="flex items-baseline justify-between text-[10px]">
        <span className={MUTED}>{label}</span>
        <span className="tabular-nums">
          {value} / {ceiling} tolerance
        </span>
      </div>
      <meter
        className={`h-2 w-full ${over ? 'text-destructive' : ''}`}
        aria-label={label}
        min={0}
        max={Math.round(max)}
        value={value}
        low={ceiling}
        high={Math.round(max)}
        optimum={0}
        aria-valuetext={`${value} load against a ${ceiling} tolerance`}
      >
        {value} of {ceiling}
      </meter>
    </div>
  );
}

function StoneRow({
  survey,
  onOpen,
}: {
  survey: StoneSurvey;
  onOpen?: (id: string, prefill: Record<string, unknown>) => void;
}) {
  return (
    <li className="space-y-1 rounded border p-2">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span>{fieldEntityLabel({ fieldId: survey.fieldId })}</span>
        <Badge
          variant={
            survey.verdict === 'pick'
              ? 'destructive'
              : survey.verdict === 'skip'
                ? 'outline'
                : 'secondary'
          }
        >
          {survey.verdict === 'pick'
            ? 'pick'
            : survey.verdict === 'skip'
              ? 'skip'
              : 'no survey'}
        </Badge>
        {survey.hours === undefined ? null : (
          <span className={`ml-auto tabular-nums ${MUTED}`}>
            {survey.hours} h · 3 ac/h
          </span>
        )}
      </div>
      {survey.stoneLoad === undefined || survey.stoneCeiling === undefined ? (
        <p className={`text-[10px] ${MUTED}`}>{survey.headline}</p>
      ) : (
        <Meter
          label="Stone load"
          value={survey.stoneLoad}
          ceiling={survey.stoneCeiling}
        />
      )}
      <p className="text-[10px]">{survey.headline}</p>
      {survey.bruiseDockageShare === undefined &&
      survey.strikeOddsPct === undefined ? null : (
        <p className={`text-[10px] ${MUTED}`}>
          Scale {survey.stoneLoad ?? '?'} of 3
          {survey.bruiseDockageShare === undefined
            ? ''
            : ` · ${Math.round(survey.bruiseDockageShare * 1000) / 10}% bruise dockage`}
          {survey.strikeOddsPct === undefined
            ? ''
            : ` · ${survey.strikeOddsPct}% strike odds`}
        </p>
      )}
      {survey.stoneAfterPick === undefined ? null : (
        <p className={`text-[10px] ${MUTED}`}>
          After pass: {survey.stoneAfterPick} load
          {survey.bruiseRiskAfterPickPct === undefined
            ? ''
            : ` · ${survey.bruiseRiskAfterPickPct}% bruise risk (est.)`}
        </p>
      )}
      {onOpen === undefined ? null : (
        <Button
          size="sm"
          variant={survey.verdict === 'pick' ? 'default' : 'outline'}
          onClick={() => onOpen('stone-pick', { field_id: survey.fieldId })}
        >
          {survey.verdict === 'pick' ? 'Plan stone pass' : 'Plan pass anyway'}
        </Button>
      )}
    </li>
  );
}

function WeedRow({
  plan,
  onOpen,
}: {
  plan: WeedPassPlan;
  onOpen?: (id: string, prefill: Record<string, unknown>) => void;
}) {
  return (
    <li className="space-y-1 rounded border p-2">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span>{fieldEntityLabel({ fieldId: plan.fieldId })}</span>
        <Badge variant="outline">{plan.stage ?? 'stage unknown'}</Badge>
        {plan.rowSpacingM === undefined ? null : (
          <span
            className={`tabular-nums ${MUTED}`}
            title="Row spacing is stored in metres; inches are the same reading converted for drill/setup sheets."
          >
            {plan.rowSpacingM} m rows ({(plan.rowSpacingM / 0.0254).toFixed(1)}{' '}
            in)
          </span>
        )}
        {plan.pressure === undefined ? null : (
          <span className="ml-auto tabular-nums">
            pressure {Math.round(plan.pressure * 100)}%
          </span>
        )}
      </div>
      {plan.refusal === undefined ? null : (
        <p className="text-[10px] text-destructive">{plan.refusal}</p>
      )}
      {plan.nextStep === undefined ? null : (
        <p className={`text-[10px] ${MUTED}`}>{plan.nextStep}</p>
      )}
      {plan.injuryWarning === undefined ? null : (
        <p className="text-[10px] text-amber-600 dark:text-amber-400">
          {plan.injuryWarning}
        </p>
      )}
      {onOpen === undefined ? null : (
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant={plan.refusal === undefined ? 'default' : 'outline'}
            onClick={() => onOpen('weed-weeder', { field_id: plan.fieldId })}
          >
            Weeder
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={plan.rowCrop === false}
            title={
              plan.refusal ??
              (plan.rowCrop === false
                ? 'Row hoe is not available for this field.'
                : undefined)
            }
            onClick={() => onOpen('weed-hoe', { field_id: plan.fieldId })}
          >
            Row hoe
          </Button>
        </div>
      )}
    </li>
  );
}

function CoverMixRow({
  credit,
  today,
  onOpen,
}: {
  credit: CoverMixCredit;
  today?: number;
  onOpen?: (id: string, prefill: Record<string, unknown>) => void;
}) {
  const window = credit.terminationWindow;
  const inWindow =
    window === undefined || today === undefined
      ? true
      : today >= window.startDay && today <= window.endDay;
  const blockedReason =
    window === undefined
      ? 'No termination window is published for this cover stand.'
      : inWindow
        ? undefined
        : `Outside the termination window (day ${window.startDay}-${window.endDay}).`;
  return (
    <li className="rounded border p-2 text-xs">
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span>{fieldEntityLabel({ fieldId: credit.fieldId })}</span>
        <Badge variant="outline">{credit.stage ?? 'cover'}</Badge>
        {credit.forageKgHa === undefined ? null : (
          <span className={`tabular-nums ${MUTED}`}>
            {Math.round(credit.forageKgHa)} kg/ha biomass
          </span>
        )}
        {credit.serviceCreditCents === undefined ? null : (
          <span className="ml-auto tabular-nums">
            ${(credit.serviceCreditCents / 100).toFixed(0)} service credit
            (projected; posts at termination)
          </span>
        )}
      </div>
      {credit.terminationWindow === undefined ? null : (
        <p className={`mt-0.5 text-[10px] ${MUTED}`}>
          Terminate between day {credit.terminationWindow.startDay} and{' '}
          {credit.terminationWindow.endDay}
          {credit.nextTool === undefined ? '' : ` · next: ${credit.nextTool}`}
        </p>
      )}
      {onOpen === undefined ? null : (
        <div className="mt-1">
          <Button
            size="sm"
            variant="outline"
            disabled={!inWindow}
            title={blockedReason}
            onClick={() => onOpen('terminate', { field_id: credit.fieldId })}
          >
            Terminate cover
          </Button>
          {blockedReason === undefined || inWindow ? null : (
            <p className="mt-0.5 text-[10px] text-destructive">
              {blockedReason}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/** Stone-survey and weed-window planners for every field that reports them. */
export function FieldPassPlanner({
  fields,
  today,
  onOpen,
}: {
  fields: readonly unknown[];
  /** Current crop-year day for window guards. */
  today?: number;
  onOpen?: (id: string, prefill: Record<string, unknown>) => void;
}) {
  const rows = fields.map(asRecord);
  // A field without a survey still gets a row: hiding it made the planner
  // look complete while a field was silently missing.
  const stones = rows.map(stoneSurvey);
  const weeds = rows
    .map(weedPassPlan)
    .filter(
      (plan) =>
        plan.stage !== undefined ||
        plan.pressure !== undefined ||
        plan.rowCrop !== undefined,
    );
  const cover = rows.map(coverMixCredit).filter(isDefined);
  if (stones.length === 0 && weeds.length === 0 && cover.length === 0) {
    return (
      <p className={`py-2 text-center text-sm ${MUTED}`}>
        No stone survey, weed window or cover-mix credit reported.
      </p>
    );
  }
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div>
        <h4 className={HEADING}>Stone survey</h4>
        {stones.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No stone survey reported.</p>
        ) : (
          <ul className="space-y-1.5">
            {stones.map((survey) => (
              <StoneRow key={survey.fieldId} survey={survey} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </div>
      <div>
        <h4 className={HEADING}>Cover-mix credit</h4>
        {cover.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No cover-mix stand reported.</p>
        ) : (
          <ul className="space-y-1.5">
            {cover.map((credit) => (
              <CoverMixRow
                key={credit.fieldId}
                credit={credit}
                {...(today === undefined ? {} : { today })}
                {...(onOpen === undefined ? {} : { onOpen })}
              />
            ))}
          </ul>
        )}
      </div>
      <div>
        <h4 className={HEADING}>Weed window</h4>
        {weeds.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No weed window reported.</p>
        ) : (
          <ul className="space-y-1.5">
            {weeds.map((plan) => (
              <WeedRow key={plan.fieldId} plan={plan} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
