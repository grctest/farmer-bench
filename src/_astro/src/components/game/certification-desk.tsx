import { useState } from 'react';
import { isString } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import type { PastureDeskView } from '@/game/desk-views';
import { fieldEntityLabel, herdEntityLabel } from '@/game/entity-label';
import { asRecord, summaryOf } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import { money, simDate, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ProgramApplicationWizard } from './program-application-wizard';
import { ProgramRecordSections } from './programs-desk';

// @lat: [[web-client#Web client#Components#Certification desk]]
/** An engine id in player words; keep the raw id in a title for support. */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}
const CERT_KIND =
  /certif|audit|organic|welfare|grass|pollinator|csa|inspection|complian|ecosystem/i;

/**
 * Certification applications flatten to kind `application`, so match them by
 * their certification reference instead of dropping the hub's main records.
 */
function isCertificationRecord(record: EntityRecordView): boolean {
  if (CERT_KIND.test(record.kind)) return true;
  if (!/application/i.test(record.kind)) return false;
  const fields = record.fields ?? {};
  return (
    Object.keys(fields).some((key) => /certif/i.test(key)) ||
    (record.links ?? []).some((link) => /^cert/i.test(link))
  );
}
const CERT_TOOL = /certif|audit|organic|verify|inspect|program/i;
const CERT_DUTY =
  /certif|audit|organic|welfare|grass|pollinator|csa|inspect|premium|transition/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly (readonly [string, RegExp, string])[] = [
  ['Scope', /scope|acres?|crop|coverage|enrolled/i, 'applies to'],
  ['Status', /status|standing|state/i, 'standing is'],
  ['Audit due', /audit|inspection|due/i, 'next audit:'],
  ['Premium', /premium|uplift|rate/i, 'premium paid:'],
  [
    'Noncompliance',
    /noncompl|violation|finding|corrective|suspend|fraud/i,
    'open concern:',
  ],
  ['Transition', /transition|remaining|expires?|certified.?at/i, 'progress:'],
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|rate/i.test(key) && value >= 0 && value <= 1)
    return `${Math.round(value * 100)}%`;
  return /days/i.test(key)
    ? `${Math.round(value)} d`
    : String(Math.round(value * 100) / 100);
}

function hintsFor(facts: readonly Fact[]): string[] {
  const hints: string[] = [];
  for (const [label, pattern, verb] of HINT_GROUPS) {
    for (const match of facts
      .filter((fact) => pattern.test(fact.label))
      .slice(0, 2)) {
      hints.push(
        `${label} · ${titleCase(match.label)}: ${verb} ${formatValue(match.label, match.value)}`,
      );
    }
  }
  return hints;
}

function dutyText(value: unknown): string {
  const record = asRecord(value);
  const affected = Array.isArray(record['affectedIds'])
    ? record['affectedIds'].join(' ')
    : '';
  return [summaryOf(value), record['kind'], record['id'], affected]
    .map((part) => String(part ?? ''))
    .join(' ');
}

function deadlineNote(value: unknown): string {
  const record = asRecord(value);
  const days = record['daysUntil'];
  const amount =
    record['amountCents'] ?? record['penaltyCents'] ?? record['feeCents'];
  const parts: string[] = [];
  if (typeof days === 'number') parts.push(`in ${Math.round(days)}d`);
  if (typeof amount === 'number' && Number.isFinite(amount))
    parts.push(money(amount));
  return parts.join(' · ');
}

interface AvailableProgramRow {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly premiumPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly transitionYears?: number;
  readonly auditProbabilityPct?: number;
  readonly annualRecordRequirement?: number;
  readonly eligibleCrops?: readonly string[];
  readonly eligibleProducts?: readonly string[];
  readonly reachableThisRun?: boolean;
  readonly premiumCarryoverOnly?: boolean;
}

/** Catalog programs from the credentials slice, enrolled or not. */
function availableProgramRows(value: unknown): AvailableProgramRow[] {
  const credentials = asRecord(value);
  if (!Array.isArray(credentials['availablePrograms'])) return [];
  return credentials['availablePrograms']
    .map((entry) => asRecord(entry))
    .flatMap((record) => {
      const id = record['id'];
      const name = record['name'];
      if (typeof id !== 'string' || typeof name !== 'string') return [];
      const number = (key: string): number | undefined =>
        typeof record[key] === 'number' ? record[key] : undefined;
      const list = (key: string): readonly string[] | undefined =>
        Array.isArray(record[key])
          ? record[key].filter(
              (entry: unknown): entry is string => typeof entry === 'string',
            )
          : undefined;
      return [
        {
          id,
          name,
          category:
            typeof record['category'] === 'string'
              ? record['category']
              : 'certification',
          ...(number('premiumPct') === undefined
            ? {}
            : { premiumPct: number('premiumPct') }),
          ...(number('feeCentsPerAcre') === undefined
            ? {}
            : { feeCentsPerAcre: number('feeCentsPerAcre') }),
          ...(number('transitionYears') === undefined
            ? {}
            : { transitionYears: number('transitionYears') }),
          ...(number('auditProbabilityPct') === undefined
            ? {}
            : { auditProbabilityPct: number('auditProbabilityPct') }),
          ...(number('annualRecordRequirement') === undefined
            ? {}
            : {
                annualRecordRequirement: number('annualRecordRequirement'),
              }),
          ...(list('eligibleCrops') === undefined
            ? {}
            : { eligibleCrops: list('eligibleCrops') }),
          ...(list('eligibleProducts') === undefined
            ? {}
            : { eligibleProducts: list('eligibleProducts') }),
          ...(typeof record['reachableThisRun'] === 'boolean'
            ? { reachableThisRun: record['reachableThisRun'] }
            : {}),
          ...(typeof record['premiumCarryoverOnly'] === 'boolean'
            ? { premiumCarryoverOnly: record['premiumCarryoverOnly'] }
            : {}),
        },
      ];
    });
}

interface CredentialRow {
  readonly id: string;
  readonly program: string;
  readonly status: string;
  readonly premiumPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly recordCount?: number;
  readonly expectedRecords?: number;
  readonly auditChancePct?: number;
  readonly transitionYears?: number;
  readonly transitionStartedYearIndex?: number;
  readonly transitionStartedDay?: number;
  readonly transitionCertifiedYearIndex?: number;
  readonly transitionCertifiedDay?: number;
  readonly transitionDaysRemaining?: number;
}

/** Certification rows from the bounded credentials slice, when published. */
function credentialRows(value: unknown): CredentialRow[] {
  const credentials = asRecord(value);
  const rows = Array.isArray(credentials['certifications'])
    ? credentials['certifications']
    : [];
  return rows
    .map((entry) => asRecord(entry))
    .flatMap((record) => {
      const program = record['name'] ?? record['certificationId'];
      if (typeof program !== 'string') return [];
      const id = typeof record['id'] === 'string' ? record['id'] : program;
      const number = (key: string): number | undefined =>
        typeof record[key] === 'number' ? record[key] : undefined;
      return [
        {
          id,
          program,
          status:
            typeof record['status'] === 'string' ? record['status'] : 'unknown',
          ...(number('premiumPct') === undefined
            ? {}
            : { premiumPct: number('premiumPct') }),
          ...(number('feeCentsPerAcre') === undefined
            ? {}
            : { feeCentsPerAcre: number('feeCentsPerAcre') }),
          ...(number('recordCount') === undefined
            ? {}
            : { recordCount: number('recordCount') }),
          ...(number('expectedRecords') === undefined
            ? {}
            : { expectedRecords: number('expectedRecords') }),
          ...(number('auditChancePct') === undefined
            ? {}
            : { auditChancePct: number('auditChancePct') }),
          ...(number('transitionYears') === undefined
            ? {}
            : { transitionYears: number('transitionYears') }),
          ...(number('transitionStartedYearIndex') === undefined
            ? {}
            : {
                transitionStartedYearIndex: number(
                  'transitionStartedYearIndex',
                ),
              }),
          ...(number('transitionStartedDay') === undefined
            ? {}
            : { transitionStartedDay: number('transitionStartedDay') }),
          ...(number('transitionCertifiedYearIndex') === undefined
            ? {}
            : {
                transitionCertifiedYearIndex: number(
                  'transitionCertifiedYearIndex',
                ),
              }),
          ...(number('transitionCertifiedDay') === undefined
            ? {}
            : { transitionCertifiedDay: number('transitionCertifiedDay') }),
          ...(number('transitionDaysRemaining') === undefined
            ? {}
            : {
                transitionDaysRemaining: number('transitionDaysRemaining'),
              }),
        },
      ];
    });
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = [
    `${base}_id`,
    `${base}Id`,
    'application_id',
    'certificate_id',
  ].find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface WelfareHerdRow {
  readonly herdId: string;
  readonly speciesId: string;
  readonly score: number;
  readonly band: string;
  readonly meetsStandard: boolean;
  readonly issues: readonly string[];
}

interface WelfareProgramRow {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly auditChancePct?: number;
  readonly annualRecordRequirement?: number;
  readonly transitionYears?: number;
  /** Crop year the transition started, when a certification application exists. */
  readonly transitionStartedYearIndex?: number;
  /** Crop year certification was granted, when it has been. */
  readonly transitionCertifiedYearIndex?: number;
  /** Days remaining in the transition, from the engine clock. */
  readonly transitionDaysRemaining?: number;
  readonly premiumCarryoverOnly: boolean;
  readonly activationNote?: string;
  readonly productIds: readonly string[];
  readonly processorOutlets: readonly string[];
  readonly recordsComplete: boolean;
  readonly recordCount?: number;
  readonly expectedRecords?: number;
  readonly minimumStandard?: number;
  readonly premiumFloor?: number;
  readonly herds: readonly WelfareHerdRow[];
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isString) : [];
}

/** Welfare certification card from the published observation projection. */
function welfareProgram(value: unknown): WelfareProgramRow | undefined {
  const observation = asRecord(value);
  const raw = asRecord(observation['welfareCertification']);
  const id = raw['certificationId'];
  const name = raw['name'];
  if (typeof id !== 'string' || typeof name !== 'string') return undefined;
  const number = (key: string): number | undefined =>
    typeof raw[key] === 'number' ? raw[key] : undefined;
  const herds = Array.isArray(raw['herds'])
    ? raw['herds'].flatMap((entry) => {
        const herd = asRecord(entry);
        const herdId = herd['herdId'];
        const score = herd['score'];
        if (typeof herdId !== 'string' || typeof score !== 'number') return [];
        return [
          {
            herdId,
            speciesId:
              typeof herd['speciesId'] === 'string'
                ? herd['speciesId']
                : 'animal',
            score,
            band: typeof herd['band'] === 'string' ? herd['band'] : 'unknown',
            meetsStandard: herd['meetsStandard'] === true,
            issues: textList(herd['issues']),
          },
        ];
      })
    : [];
  const processorOutlets = Array.isArray(raw['processorOutlets'])
    ? raw['processorOutlets'].flatMap((entry) => {
        const processor = asRecord(entry);
        const label = processor['name'] ?? processor['id'];
        return typeof label === 'string' ? [label] : [];
      })
    : [];
  return {
    id,
    name,
    status: typeof raw['status'] === 'string' ? raw['status'] : 'unknown',
    ...(number('premiumPct') === undefined
      ? {}
      : { premiumPct: number('premiumPct') }),
    ...(number('feeCentsPerAcre') === undefined
      ? {}
      : { feeCentsPerAcre: number('feeCentsPerAcre') }),
    ...(number('auditChancePct') === undefined
      ? {}
      : { auditChancePct: number('auditChancePct') }),
    ...(number('annualRecordRequirement') === undefined
      ? {}
      : { annualRecordRequirement: number('annualRecordRequirement') }),
    ...(number('transitionYears') === undefined
      ? {}
      : { transitionYears: number('transitionYears') }),
    ...(number('transitionStartedYearIndex') === undefined
      ? {}
      : { transitionStartedYearIndex: number('transitionStartedYearIndex') }),
    ...(number('transitionCertifiedYearIndex') === undefined
      ? {}
      : {
          transitionCertifiedYearIndex: number('transitionCertifiedYearIndex'),
        }),
    ...(number('transitionDaysRemaining') === undefined
      ? {}
      : { transitionDaysRemaining: number('transitionDaysRemaining') }),
    premiumCarryoverOnly: raw['premiumCarryoverOnly'] === true,
    ...(typeof raw['activationNote'] === 'string'
      ? { activationNote: raw['activationNote'] }
      : {}),
    productIds: textList(raw['productIds']),
    processorOutlets,
    recordsComplete: raw['recordsComplete'] === true,
    ...(number('recordCount') === undefined
      ? {}
      : { recordCount: number('recordCount') }),
    ...(number('expectedRecords') === undefined
      ? {}
      : { expectedRecords: number('expectedRecords') }),
    ...(number('minimumStandard') === undefined
      ? {}
      : { minimumStandard: number('minimumStandard') }),
    ...(number('premiumFloor') === undefined
      ? {}
      : { premiumFloor: number('premiumFloor') }),
    herds,
  };
}

function WelfareCard({
  program,
  pasture,
}: {
  program: WelfareProgramRow;
  pasture: PastureDeskView | undefined;
}) {
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle>Welfare certification</CardTitle>
        {program.status === 'certified' ? null : (
          <p className="text-xs text-warning">
            Not certified this season — the premium does not apply yet.
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant={program.status === 'certified' ? 'default' : 'outline'}
          >
            {titleCase(program.status.replaceAll('_', ' '))}
          </Badge>
          {program.premiumPct === undefined ? null : (
            <Badge variant="secondary">{program.premiumPct}% premium</Badge>
          )}
          {program.feeCentsPerAcre === undefined ? null : (
            <Badge variant="secondary">
              {money(program.feeCentsPerAcre)}/acre
            </Badge>
          )}
          {program.auditChancePct === undefined ? null : (
            <Badge
              variant="outline"
              title="Seeded audit chance: the probability an inspection is triggered this season."
            >
              {program.auditChancePct}% audit risk
            </Badge>
          )}
          {program.annualRecordRequirement === undefined ? null : (
            <Badge variant="outline">
              {program.annualRecordRequirement} record/yr
            </Badge>
          )}
          {program.transitionYears === undefined ? null : (
            <Badge variant="outline">
              {program.transitionYears === 0
                ? 'this season'
                : `${program.transitionYears} yr transition`}
            </Badge>
          )}
        </div>
        {program.minimumStandard === undefined ||
        program.premiumFloor === undefined ? null : (
          <p className={`text-[11px] ${MUTED}`}>
            Welfare bands: a herd at {program.premiumFloor}+ earns the premium;
            at {program.minimumStandard}+ it meets the buyer minimum standard,
            below that it is discounted.
          </p>
        )}
        {program.activationNote === undefined ? null : (
          <p className={`text-xs ${MUTED}`}>{program.activationNote}</p>
        )}
        {program.premiumCarryoverOnly ? (
          <p className="text-xs text-warning">
            Carryover only: the transition cannot finish inside this run.
          </p>
        ) : null}
        {program.transitionYears === undefined ||
        program.transitionYears <= 0 ? null : (
          <div className="text-xs">
            <h3 className={LABEL}>Transition timeline</h3>
            <ol className="flex flex-wrap gap-1">
              {Array.from({ length: program.transitionYears }, (_, index) => {
                const year =
                  (program.transitionStartedYearIndex ?? 0) + index + 1;
                const certified =
                  program.transitionCertifiedYearIndex !== undefined &&
                  year <= program.transitionCertifiedYearIndex;
                const final = index === program.transitionYears - 1;
                return (
                  <li key={year}>
                    <Badge variant={certified ? 'secondary' : 'outline'}>
                      Year {year} ·{' '}
                      {certified
                        ? 'certified'
                        : final
                          ? 'certification'
                          : 'transition'}
                    </Badge>
                  </li>
                );
              })}
            </ol>
            {program.transitionDaysRemaining === undefined ? null : (
              <p className={MUTED}>
                {program.transitionDaysRemaining} day(s) remaining in the
                transition.
              </p>
            )}
          </div>
        )}
        <div className="text-xs">
          <h3 className={LABEL}>Covered livestock products</h3>
          <div className="flex flex-wrap gap-1">
            {program.productIds.length === 0 ? (
              <span className={MUTED}>None published.</span>
            ) : (
              program.productIds.map((product) => (
                <Badge key={product} variant="outline" title={product}>
                  {titleCase(product.replaceAll('_', ' '))}
                </Badge>
              ))
            )}
          </div>
        </div>
        <p className={`text-xs ${MUTED}`}>
          Processor outlets:{' '}
          {program.processorOutlets.length === 0
            ? 'none published'
            : program.processorOutlets.join(', ')}
        </p>
        <p className="text-xs tabular-nums">
          Records: {program.recordCount ?? 0}/
          {program.expectedRecords ?? program.annualRecordRequirement ?? '?'}
          {program.recordsComplete ? ' · complete' : ' · incomplete'}
        </p>
        <div>
          <h3 className={LABEL}>Herd panel</h3>
          {program.herds.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No herds on the farm yet.</p>
          ) : (
            <ul className="space-y-1">
              {program.herds.map((herd) => (
                <li
                  key={herd.herdId}
                  className="rounded border border-border/60 px-2 py-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span title={herd.herdId}>
                      {herdEntityLabel({
                        herdId: herd.herdId,
                        species: herd.speciesId,
                      })}
                    </span>
                    <Badge variant="outline">{titleCase(herd.speciesId)}</Badge>
                    <Badge
                      variant={herd.meetsStandard ? 'secondary' : 'destructive'}
                    >
                      {titleCase(herd.band)} {herd.score}
                    </Badge>
                    <span className={MUTED}>
                      {herd.meetsStandard
                        ? 'meets welfare standard'
                        : 'below welfare standard'}
                    </span>
                  </div>
                  <Progress
                    className="mt-1"
                    value={herd.score}
                    max={100}
                    aria-label={`${herd.herdId} welfare score ${herd.score}`}
                  />
                  {herd.issues.length === 0 ? null : (
                    <p className="text-[11px] text-warning">
                      Concerns: {herd.issues.join(', ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="text-xs">
          <h3 className={LABEL}>Housing, paddock and stocking</h3>
          {pasture === undefined ? (
            <p className={MUTED}>
              No pasture projection is published; the paddock rest and residual
              readout is unavailable.
            </p>
          ) : (
            <>
              {pasture.paddocks.length === 0 ? (
                <p className={MUTED}>No paddocks reported.</p>
              ) : (
                <ul className="space-y-0.5">
                  {pasture.paddocks.map((paddock) => (
                    <li
                      key={paddock.paddockId}
                      className="flex flex-wrap gap-x-2"
                    >
                      <span className="font-medium">{paddock.paddockId}</span>
                      <span className="tabular-nums">
                        rest {paddock.restDays}/{paddock.restDaysRequired}d
                      </span>
                      <span className={MUTED}>
                        residual{' '}
                        {paddock.residualCm === null
                          ? 'not measured'
                          : `${paddock.residualCm} cm`}{' '}
                        ({paddock.residualBand})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {pasture.stocking.length === 0 ? null : (
                <ul className="mt-1 space-y-0.5">
                  {pasture.stocking.map((row) => (
                    <li key={row.herdId} className="flex flex-wrap gap-x-2">
                      <span>{row.herdId}</span>
                      <span className="tabular-nums">
                        {row.densityAuHa} AU/ha vs {row.sustainableAuHa}{' '}
                        sustainable
                      </span>
                      <Badge
                        variant={row.overstocked ? 'destructive' : 'outline'}
                      >
                        {row.overstocked ? 'overstocked' : 'within capacity'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface GrassFedRecordRow {
  readonly herdId?: string;
  readonly fieldId?: string;
  readonly kind: string;
  readonly day: number;
  readonly yearIndex: number;
}

interface GrassFedHerdRow {
  readonly herdId: string;
  readonly speciesId: string;
  readonly head: number;
  readonly housing: string;
  readonly paddockId?: string;
}

interface GrassFedProgramRow {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly premiumPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly auditChancePct?: number;
  readonly annualRecordRequirement?: number;
  readonly transitionYears?: number;
  readonly premiumCarryoverOnly: boolean;
  readonly activationNote?: string;
  readonly productIds: readonly string[];
  readonly recordsComplete: boolean;
  readonly recordCount?: number;
  readonly expectedRecords?: number;
  readonly records: readonly GrassFedRecordRow[];
  readonly grazingHerds: readonly GrassFedHerdRow[];
  readonly pastureAcres?: number;
  readonly paddockCount?: number;
  readonly eligibilityReady?: boolean;
  readonly eligibilityReason?: string;
  readonly notModelled: readonly string[];
}

/** Grass-fed certification card from the published observation projection. */
function grassFedProgram(value: unknown): GrassFedProgramRow | undefined {
  const observation = asRecord(value);
  const raw = asRecord(observation['grassFedCertification']);
  const id = raw['certificationId'];
  const name = raw['name'];
  if (typeof id !== 'string' || typeof name !== 'string') return undefined;
  const number = (key: string): number | undefined =>
    typeof raw[key] === 'number' ? raw[key] : undefined;
  const records = Array.isArray(raw['records'])
    ? raw['records'].flatMap((entry) => {
        const record = asRecord(entry);
        const kind = record['kind'];
        const day = record['day'];
        if (typeof kind !== 'string' || typeof day !== 'number') return [];
        return [
          {
            ...(typeof record['herdId'] === 'string'
              ? { herdId: record['herdId'] }
              : {}),
            ...(typeof record['fieldId'] === 'string'
              ? { fieldId: record['fieldId'] }
              : {}),
            kind,
            day,
            yearIndex:
              typeof record['yearIndex'] === 'number' ? record['yearIndex'] : 0,
          },
        ];
      })
    : [];
  const grazingHerds = Array.isArray(raw['grazingHerds'])
    ? raw['grazingHerds'].flatMap((entry) => {
        const herd = asRecord(entry);
        const herdId = herd['herdId'];
        if (typeof herdId !== 'string') return [];
        return [
          {
            herdId,
            speciesId:
              typeof herd['speciesId'] === 'string'
                ? herd['speciesId']
                : 'animal',
            head: typeof herd['head'] === 'number' ? herd['head'] : 0,
            housing:
              typeof herd['housing'] === 'string'
                ? herd['housing']
                : 'confined',
            ...(typeof herd['paddockId'] === 'string'
              ? { paddockId: herd['paddockId'] }
              : {}),
          },
        ];
      })
    : [];
  const pasture = asRecord(raw['pasture']);
  const eligibility = asRecord(raw['eligibility']);
  return {
    id,
    name,
    status: typeof raw['status'] === 'string' ? raw['status'] : 'unknown',
    ...(number('premiumPct') === undefined
      ? {}
      : { premiumPct: number('premiumPct') }),
    ...(number('feeCentsPerAcre') === undefined
      ? {}
      : { feeCentsPerAcre: number('feeCentsPerAcre') }),
    ...(number('auditChancePct') === undefined
      ? {}
      : { auditChancePct: number('auditChancePct') }),
    ...(number('annualRecordRequirement') === undefined
      ? {}
      : { annualRecordRequirement: number('annualRecordRequirement') }),
    ...(number('transitionYears') === undefined
      ? {}
      : { transitionYears: number('transitionYears') }),
    premiumCarryoverOnly: raw['premiumCarryoverOnly'] === true,
    ...(typeof raw['activationNote'] === 'string'
      ? { activationNote: raw['activationNote'] }
      : {}),
    productIds: textList(raw['productIds']),
    recordsComplete: raw['recordsComplete'] === true,
    ...(number('recordCount') === undefined
      ? {}
      : { recordCount: number('recordCount') }),
    ...(number('expectedRecords') === undefined
      ? {}
      : { expectedRecords: number('expectedRecords') }),
    records,
    grazingHerds,
    ...(typeof pasture['pastureAcres'] === 'number'
      ? { pastureAcres: pasture['pastureAcres'] }
      : {}),
    ...(typeof pasture['paddockCount'] === 'number'
      ? { paddockCount: pasture['paddockCount'] }
      : {}),
    ...(typeof eligibility['ready'] === 'boolean'
      ? { eligibilityReady: eligibility['ready'] }
      : {}),
    ...(typeof eligibility['reason'] === 'string'
      ? { eligibilityReason: eligibility['reason'] }
      : {}),
    notModelled: textList(raw['notModelled']),
  };
}

function rotationText(
  rotation: PastureDeskView['paddocks'][number]['rotation'],
): string {
  if (rotation.ok) return 'ready to graze';
  if (rotation.restDaysShort > 0) {
    return `${rotation.code.replaceAll('_', ' ').toLowerCase()} · ${rotation.restDaysShort} rest days short`;
  }
  return rotation.code.replaceAll('_', ' ').toLowerCase();
}

function GrassFedCard({
  program,
  pasture,
  actions,
  onOpenAction,
  onOpenDesk,
}: {
  program: GrassFedProgramRow;
  pasture: PastureDeskView | undefined;
  actions: DeskProps['actions'];
  onOpenAction: DeskProps['onOpenAction'];
  onOpenDesk?: DeskProps['onOpenDesk'];
}) {
  const managePasture = actions.find(
    (action) => action.toolName === 'manage_pasture',
  );
  const byKind = new Map<string, number>();
  for (const record of program.records) {
    byKind.set(record.kind, (byKind.get(record.kind) ?? 0) + 1);
  }
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle>Grass-fed certification</CardTitle>
        {program.status === 'certified' ? null : (
          <p className="text-xs text-warning">
            Not certified this season — the premium does not apply yet.
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant={program.status === 'certified' ? 'default' : 'outline'}
          >
            {titleCase(program.status.replaceAll('_', ' '))}
          </Badge>
          {program.premiumPct === undefined ? null : (
            <Badge variant="secondary">{program.premiumPct}% premium</Badge>
          )}
          {program.feeCentsPerAcre === undefined ? null : (
            <Badge variant="secondary">
              {money(program.feeCentsPerAcre)}/acre
            </Badge>
          )}
          {program.auditChancePct === undefined ? null : (
            <Badge
              variant="outline"
              title="Seeded audit chance: the probability an inspection is triggered this season."
            >
              {program.auditChancePct}% audit risk
            </Badge>
          )}
          {program.annualRecordRequirement === undefined ? null : (
            <Badge variant="outline">
              {program.annualRecordRequirement} record/yr
            </Badge>
          )}
          {program.transitionYears === undefined ? null : (
            <Badge variant="outline">
              {program.transitionYears === 0
                ? 'this season'
                : `${program.transitionYears} yr transition`}
            </Badge>
          )}
        </div>
        <p className={`text-xs ${MUTED}`}>
          {program.eligibilityReady === true
            ? 'Enrolment: eligible from pasture or forage evidence.'
            : `Enrolment: ${program.eligibilityReason ?? 'not eligible yet'}.`}
        </p>
        {program.activationNote === undefined ? null : (
          <p className={`text-xs ${MUTED}`}>{program.activationNote}</p>
        )}
        {program.premiumCarryoverOnly ? (
          <p className="text-xs text-warning">
            Carryover only: the transition cannot finish inside this run.
          </p>
        ) : null}
        <div className="text-xs">
          <h3 className={LABEL}>Covered livestock products</h3>
          <div className="flex flex-wrap gap-1">
            {program.productIds.length === 0 ? (
              <span className={MUTED}>None published.</span>
            ) : (
              program.productIds.map((product) => (
                <Badge key={product} variant="outline" title={product}>
                  {titleCase(product.replaceAll('_', ' '))}
                </Badge>
              ))
            )}
          </div>
        </div>
        <p className="text-xs tabular-nums">
          Records: {program.recordCount ?? 0}/
          {program.expectedRecords ?? program.annualRecordRequirement ?? '?'}
          {program.recordsComplete ? ' · complete' : ' · incomplete'}
        </p>
        {program.records.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No grazing records filed yet. File a dated record against completed
            herd work to keep the claim audit-ready.
          </p>
        ) : (
          <div className="text-xs">
            <h3 className={LABEL}>Grazing log</h3>
            <table className="w-full tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Dated certification records, most recent last.
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Date
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Kind
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Herd
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Field
                  </th>
                </tr>
              </thead>
              <tbody>
                {program.records.map((record, index) => (
                  <tr
                    key={`${record.kind}-${record.day}-${index}`}
                    className="border-b border-border/50"
                  >
                    <td className="py-1">
                      {simDate(record.day, record.yearIndex)}
                    </td>
                    <td className="py-1">{titleCase(record.kind)}</td>
                    <td className="py-1">
                      {record.herdId === undefined
                        ? '—'
                        : herdEntityLabel({ herdId: record.herdId })}
                    </td>
                    <td className="py-1">
                      {record.fieldId === undefined
                        ? '—'
                        : fieldEntityLabel({ fieldId: record.fieldId })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`pt-1 ${MUTED}`}>
              Summary: {program.records.length} record
              {program.records.length === 1 ? '' : 's'} ·{' '}
              {[...byKind.entries()]
                .map(([kind, count]) => `${titleCase(kind)} ${count}`)
                .join(' · ')}
            </p>
          </div>
        )}
        <div className="text-xs">
          <h3 className={LABEL}>Pasture</h3>
          {pasture === undefined ? (
            <p className={MUTED}>
              {program.pastureAcres === undefined &&
              program.paddockCount === undefined
                ? 'No pasture on the farm yet. Lease grazing acres and assign them in the Animals desk.'
                : `Pasture: ${program.paddockCount ?? 0} paddock${(program.paddockCount ?? 0) === 1 ? '' : 's'} · ${program.pastureAcres ?? 0} acres. The full rotation board is in the Animals desk.`}
            </p>
          ) : (
            <div className="space-y-1">
              <p className="tabular-nums">
                {pasture.paddocks.length} paddock
                {pasture.paddocks.length === 1 ? '' : 's'} ·{' '}
                {pasture.pastureAcres} acres · {pasture.stocking.length} herd
                {pasture.stocking.length === 1 ? '' : 's'} stocked
              </p>
              {pasture.paddocks.length === 0 ? (
                <p className={MUTED}>No paddocks established yet.</p>
              ) : (
                <table className="w-full tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Paddock
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Herd
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Rest
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Residual
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Rotation
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pasture.paddocks.slice(0, 8).map((paddock) => (
                      <tr
                        key={paddock.paddockId}
                        className="border-b border-border/50"
                      >
                        <th scope="row" className="py-1 text-left font-normal">
                          {plainId(paddock.paddockId)}
                        </th>
                        <td className="py-1">
                          {paddock.herdId == null
                            ? '—'
                            : plainId(paddock.herdId)}
                        </td>
                        <td className="py-1 text-right">
                          {paddock.restDays}/{paddock.restDaysRequired} d
                        </td>
                        <td className="py-1 text-right">
                          {paddock.residualCm === null
                            ? '—'
                            : `${paddock.residualCm} cm`}
                        </td>
                        <td className="py-1">
                          {rotationText(paddock.rotation)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {pasture.paddocks.length > 8 ? (
                <p className={MUTED}>
                  Showing the first 8 paddocks; the rest are on the pasture
                  board.
                </p>
              ) : null}
              {program.grazingHerds.length === 0 ? null : (
                <p className={MUTED}>
                  Grazing herds:{' '}
                  {program.grazingHerds
                    .map(
                      (herd) =>
                        `${herd.herdId} (${titleCase(herd.speciesId)}, ${herd.head} head, ${herd.housing}${herd.paddockId === undefined ? '' : ` on ${herd.paddockId}`})`,
                    )
                    .join(' · ')}
                </p>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-1 pt-1">
            {onOpenDesk === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenDesk('animals')}
              >
                Open pasture board
              </Button>
            )}
            {managePasture === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                disabled={!managePasture.available}
                title={managePasture.reason ?? managePasture.description}
                onClick={() => onOpenAction(managePasture.id, {})}
              >
                Manage pasture
              </Button>
            )}
          </div>
        </div>
        {program.notModelled.length === 0 ? null : (
          <ul className={`space-y-0.5 text-[11px] ${MUTED}`}>
            {program.notModelled.map((note) => (
              <li key={note}>Not modelled: {note}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CertificationDesk({
  context,
  actions,
  onOpenAction,
  onOpenDesk,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [wizardOpen, setWizardOpen] = useState(false);

  const certRecords = context.records.filter(isCertificationRecord);
  const certDeadlines = context.deadlines.filter((entry) =>
    CERT_DUTY.test(dutyText(entry)),
  );
  const countOf = (pattern: RegExp) =>
    certRecords.filter((record) => pattern.test(record.kind)).length;
  const chips = [
    `Certifications: ${countOf(/certif/i)}`,
    `Audits due: ${certDeadlines.filter((entry) => /audit|inspect/i.test(dutyText(entry))).length}`,
    `Premiums tracked: ${certRecords.filter((record) => Object.keys(record.fields ?? {}).some((key) => /premium/i.test(key))).length}`,
    `Records: ${certRecords.length}`,
  ];
  const credentials = credentialRows(context.desks?.sales?.credentials);
  const availablePrograms = availableProgramRows(
    context.desks?.sales?.credentials,
  );
  const welfare = welfareProgram(context.observation);
  const grassFed = grassFedProgram(context.observation);
  const pasture = context.desks?.pasture;
  const slowTransition = credentials.filter(
    (row) => (row.transitionYears ?? 0) > 0,
  );
  const quickTransition = credentials.filter(
    (row) => row.transitionYears === 0,
  );
  const transitionTradeoff =
    slowTransition.length === 0
      ? undefined
      : `Transition trade-off: ${slowTransition
          .map(
            (row) =>
              `${row.program} takes ${row.transitionYears} year${row.transitionYears === 1 ? '' : 's'}`,
          )
          .join(', ')}${
          quickTransition.length === 0
            ? ''
            : `, while ${quickTransition
                .map((row) => row.program)
                .join(', ')} can certify this season`
        }. The premium starts only after the transition completes.`;

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of certRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Scalar][];
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints =
    selected === undefined
      ? []
      : hintsFor([
          ...fields.map(([label, value]) => ({ label, value })),
          ...liveMetrics,
        ]);
  const relatedDeadlines = context.deadlines
    .filter((entry) => {
      const text = dutyText(entry);
      return (
        CERT_DUTY.test(text) ||
        (selected !== undefined &&
          text.toLowerCase().includes(selected.id.toLowerCase()))
      );
    })
    .slice(0, 12);
  const quickActions = actions
    .filter((action) =>
      CERT_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      {wizardOpen ? (
        <ProgramApplicationWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided application
          </Button>
        </div>
      )}

      <header className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <Badge key={chip}>{chip}</Badge>
        ))}
      </header>
      <p className="text-[11px] text-muted-foreground">
        Certification records are paged — an old certificate can drop off the
        retained window. Audit risk is a seeded check probability, not a
        verification of a stored record.
      </p>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Certification programs</CardTitle>
          {credentials.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No certification programs published for this session.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Premium, fee and audit chance come from the certification
                  catalog; a missing cell is not published.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Program
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Status
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Premium
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Fee / acre
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Records
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Audit risk
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Transition
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {credentials.map((row) => (
                    <tr key={row.id} className="border-b border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        {row.program}
                      </th>
                      <td className="py-1">{row.status}</td>
                      <td className="py-1 text-right">
                        {row.premiumPct === undefined
                          ? 'not published'
                          : `${row.premiumPct}%`}
                      </td>
                      <td className="py-1 text-right">
                        {row.feeCentsPerAcre === undefined
                          ? 'not published'
                          : `${money(row.feeCentsPerAcre)}/acre`}
                      </td>
                      <td className="py-1 text-right">
                        {row.recordCount === undefined
                          ? 'not published'
                          : `${row.recordCount}/${row.expectedRecords ?? '?'}`}
                      </td>
                      <td className="py-1 text-right">
                        {row.auditChancePct === undefined
                          ? 'not published'
                          : `${row.auditChancePct}%`}
                      </td>
                      <td className="py-1 text-right">
                        {row.transitionYears === undefined
                          ? 'not published'
                          : row.transitionYears === 0
                            ? 'this season'
                            : `${row.transitionYears} yr`}
                        {row.transitionDaysRemaining === undefined ||
                        row.transitionDaysRemaining === 0
                          ? null
                          : ` · ${row.transitionDaysRemaining} d left`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {transitionTradeoff === undefined ? null : (
            <p className={`text-[11px] ${MUTED}`}>{transitionTradeoff}</p>
          )}
        </CardContent>
      </Card>

      {availablePrograms.length === 0 ? null : (
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Available programs</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              Every catalog certification, enrolled or not. Eligibility and
              audit probability are the engine&apos;s own figures.
            </p>
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Program
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Category
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Premium
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Fee / acre
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Transition
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Audit risk
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Eligibility
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {availablePrograms.map((program) => (
                    <tr
                      key={program.id}
                      className="border-b border-border/50"
                    >
                      <th
                        scope="row"
                        className="py-1 text-left font-normal"
                        title={program.id}
                      >
                        {program.name}
                      </th>
                      <td className="py-1">{titleCase(program.category)}</td>
                      <td className="py-1 text-right">
                        {program.premiumPct === undefined
                          ? 'not published'
                          : `${program.premiumPct}%`}
                      </td>
                      <td className="py-1 text-right">
                        {program.feeCentsPerAcre === undefined
                          ? 'not published'
                          : `${money(program.feeCentsPerAcre)}/acre`}
                      </td>
                      <td className="py-1 text-right">
                        {program.transitionYears === undefined
                          ? 'not published'
                          : program.transitionYears === 0
                            ? 'this season'
                            : `${program.transitionYears} yr`}
                      </td>
                      <td className="py-1 text-right">
                        {program.auditProbabilityPct === undefined
                          ? 'not published'
                          : `${program.auditProbabilityPct}%`}
                      </td>
                      <td className="py-1">
                        <span className="flex flex-wrap gap-1">
                          {(program.eligibleCrops ?? [])
                            .slice(0, 3)
                            .map((crop) => (
                              <Badge key={crop} variant="outline">
                                {crop}
                              </Badge>
                            ))}
                          {program.reachableThisRun === false ? (
                            <Badge variant="destructive">
                              unreachable this run
                            </Badge>
                          ) : program.reachableThisRun === true ? (
                            <Badge variant="outline">reachable</Badge>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {welfare === undefined ? null : (
        <WelfareCard program={welfare} pasture={pasture} />
      )}
      {grassFed === undefined ? null : (
        <GrassFedCard
          program={grassFed}
          pasture={pasture}
          actions={actions}
          onOpenAction={onOpenAction}
          {...(onOpenDesk === undefined ? {} : { onOpenDesk })}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Certification hub</CardTitle>
            <Input
              aria-label="Search certification records"
              placeholder="Search certifications, audits, premiums…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No certification records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => {
                        const rowFacts = Object.entries(record.fields ?? {})
                          .filter(([key]) =>
                            /status|scope|premium|certif|acres|fee|record/i.test(
                              key,
                            ),
                          )
                          .slice(0, 4) as [string, Scalar][];
                        return (
                          <li key={`${record.kind}:${record.id}`}>
                            <button
                              type="button"
                              aria-pressed={isActive(record)}
                              onClick={() => setSelected(record)}
                              className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                            >
                              <span title={record.id}>
                                {record.label ?? plainId(record.id)}
                              </span>
                              <span className={`text-[10px] ${MUTED}`}>
                                {record.id}
                              </span>

                              {rowFacts.map(([key, value]) => (
                                <span
                                  key={key}
                                  className="rounded border px-1 text-[10px] text-muted-foreground"
                                >
                                  {titleCase(key)}: {formatValue(key, value)}
                                </span>
                              ))}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Selected record</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a certification, audit, or inspection record on the left
                to see its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{titleCase(selected.kind)}</Badge>
                  <span title={selected.id}>
                    {selected.label ?? plainId(selected.id)}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>{selected.id}</span>
                  <Button
                    className="ml-auto"
                    aria-label={`Copy record reference ${selected.id}`}
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy reference
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <div>
                  <h3 className={LABEL}>Live status</h3>
                  {fields.length + liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No values reported for this record.
                    </p>
                  ) : (
                    <FieldList
                      entries={[
                        ...fields.map(([label, value]) => ({ label, value })),
                        ...liveMetrics,
                      ]}
                    />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h3 className={LABEL}>What this means</h3>
                    <p className={`text-xs ${MUTED}`}>{hints.join(' ')}</p>
                  </div>
                )}
                <ProgramRecordSections
                  record={selected}
                  currentDay={context.session.day}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Related deadlines</CardTitle>
          {relatedDeadlines.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No certification or audit deadlines right now.
            </p>
          ) : (
            <ul
              className="space-y-1"
              aria-label="Related certification deadlines"
            >
              {relatedDeadlines.map((entry, index) => {
                const enablingTool = asRecord(entry)['enablingTool'];
                const deadlineAction =
                  typeof enablingTool === 'string'
                    ? actions.find(
                        (candidate) => candidate.toolName === enablingTool,
                      )
                    : undefined;
                return (
                  <li
                    key={index}
                    className="flex flex-wrap items-baseline gap-2 text-xs"
                  >
                    <Badge variant="outline">
                      {titleCase(
                        String(asRecord(entry)['kind'] ?? 'deadline'),
                      )}
                    </Badge>
                    <span>{summaryOf(entry)}</span>
                    <span className={MUTED}>{deadlineNote(entry)}</span>
                    {deadlineAction === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!deadlineAction.available}
                        title={
                          deadlineAction.reason ?? deadlineAction.description
                        }
                        onClick={() => onOpenAction(deadlineAction.id, {})}
                      >
                        {deadlineAction.label}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <CardTitle>Quick actions</CardTitle>
          {quickActions.map((action) => (
            <Button
              key={action.id}
              disabled={!action.available}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No certification actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
