/** Defines agent tools for applying to and managing farm support programs. */
import {
  DISASTER_AID_POOLS_CENTS,
  DISASTER_AID_RATES_CENTS,
} from '../../engine/disaster-aid.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import {
  acreageReportKey,
  type ExtendedProgramDefinition,
  evaluateExtendedProgram,
  parseAcreageReportKey,
} from '../../engine/programs.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Provisional disaster programmes (Plan 19 T8); rates and pools are low-confidence. */
const DISASTER_PROGRAMS: Readonly<Record<string, ExtendedProgramDefinition>> = {
  livestock_indemnity: {
    id: 'livestock_indemnity',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['livestock_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 2_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  feed_disaster: {
    id: 'feed_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['feed_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.feed,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.feed,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  grazing_disaster: {
    id: 'grazing_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['pasture_records', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.grazing,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.grazing,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  bee_disaster: {
    id: 'bee_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['apiary_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 1_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
};

/** Provisional cost-share programmes; rates and pools are low-confidence. */
const COST_SHARE_PROGRAMS: Readonly<
  Record<
    string,
    {
      readonly rateCentsPerAcre: number;
      readonly costSharePct: number;
      readonly poolCents: number;
      readonly lagDays: number;
    }
  >
> = {
  eqip: {
    rateCentsPerAcre: 4_500,
    costSharePct: 50,
    poolCents: 5_000_000,
    lagDays: 45,
  },
  csp: {
    rateCentsPerAcre: 3_000,
    costSharePct: 40,
    poolCents: 3_000_000,
    lagDays: 60,
  },
};

/** Provisional PLC reference prices (cents/unit) by crop. */
export const ARC_PLC_REFERENCE_CENTS: Readonly<Record<string, number>> = {
  corn: 370,
  soybean: 840,
  winter_wheat: 550,
};

/** ARC/PLC election deadline (day of crop year). Provisional. */
export const ARC_PLC_DEADLINE_DAY = 306;

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/** Shared programs tool entries constant used across programs calculations. */
export const programsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24,
    tool: {
      name: 'apply_grant',
      domain: 'programs',
      action: 'apply',
      phase: 'M/A/E',
      description:
        'Apply for a program grant. program_id arc_plc records an ARC/PLC election (answers.election ARC|PLC, answers.crop); other ids are recorded as submitted.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        if (programId !== 'arc_plc') {
          const baseProgram = programId.split(':')[0] ?? programId;
          const disasterDefinition = DISASTER_PROGRAMS[baseProgram];
          if (disasterDefinition !== undefined) {
            const acres = numberArg(input, 'acres', 0);
            if (!Number.isFinite(acres) || acres < 0) {
              return { state, code: 'VALIDATION_ERROR', data: { acres } };
            }
            const applications = state.programsState?.applications ?? [];
            const filedDocuments = Array.isArray(input['filedDocuments'])
              ? input['filedDocuments'].filter(
                  (item): item is string => typeof item === 'string',
                )
              : [];
            const poolRemaining =
              state.programsState?.funds[baseProgram] ??
              disasterDefinition.poolCents;
            const decision = evaluateExtendedProgram(
              disasterDefinition,
              {
                programId: baseProgram,
                applicationDay: state.clock.day,
                acres,
                eligibleCostCents: 0,
                filedDocuments,
                activeProgramIds: applications,
                practiceStarted: input['practiceStarted'] === true,
                approved: input['approved'] === true,
                conservationCompliant: input['conservationCompliant'] !== false,
                acreageReportFiled: applications.some((application) => {
                  const parsed = parseAcreageReportKey(application);
                  return (
                    parsed !== null &&
                    parsed.yearIndex === state.clock.yearIndex
                  );
                }),
                insuranceEnrolled: (state.insurance?.policies ?? []).length > 0,
              },
              poolRemaining,
            );
            if (decision.code !== 'OK') {
              return {
                state,
                code: decision.code,
                data: { ...decision },
              };
            }
            const dueDayRaw = decision.dueDay;
            const dueDay = ((dueDayRaw - 1) % 365) + 1;
            const dueYearIndex =
              state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
            const unit = baseProgram === 'bee_disaster' ? 'colony' : 'head';
            // Rates are still uncalibrated (Plan 19 T8), so an approved
            // disaster application records eligibility without booking a
            // zero-value receivable.
            if (decision.paymentCents <= 0) {
              return {
                state: {
                  ...state,
                  programsState: {
                    applications: [...applications, programId],
                    funds: {
                      ...(state.programsState?.funds ?? {}),
                      [baseProgram]: decision.poolRemainingAfterCents,
                    },
                  },
                },
                code: 'OK',
                data: {
                  programId,
                  status: 'approved',
                  acres,
                  paymentCents: 0,
                  paymentPendingRates: true,
                },
              };
            }
            const item = {
              id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
              dueDay,
              dueYearIndex,
              kind: 'grant_payment',
              amountCents: decision.paymentCents,
              productId: baseProgram,
              quantity: acres,
              unit,
            };
            const ledger = postLedgerEntry(
              state.ledger,
              state.clock,
              `Grant receivable: ${programId}`,
              [
                {
                  accountId: 'receivables',
                  direction: 'debit',
                  amountCents: decision.paymentCents,
                },
                {
                  accountId: 'gov_payments',
                  direction: 'credit',
                  amountCents: decision.paymentCents,
                },
              ],
            );
            return {
              state: {
                ...state,
                ledger,
                programsState: {
                  applications: [...applications, programId],
                  funds: {
                    ...(state.programsState?.funds ?? {}),
                    [baseProgram]: decision.poolRemainingAfterCents,
                  },
                },
                scheduled: [...state.scheduled, item],
              },
              code: 'OK',
              data: {
                programId,
                status: 'approved',
                acres,
                paymentCents: decision.paymentCents,
                dueDay,
                dueYearIndex,
              },
            };
          }
          const definition = COST_SHARE_PROGRAMS[baseProgram];
          if (definition === undefined) {
            const applications = [
              ...(state.programsState?.applications ?? []),
              programId,
            ];
            const funds = { ...(state.programsState?.funds ?? {}) };
            return {
              state: { ...state, programsState: { applications, funds } },
              code: 'OK',
              data: { programId, status: 'submitted' },
            };
          }
          const acres = numberArg(
            input,
            'acres',
            numberArg(input, 'acresEnrolled', 0),
          );
          if (!Number.isFinite(acres) || acres <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres },
            };
          }
          const eligibleCostCents = numberArg(
            input,
            'eligibleCostCents',
            Math.round(acres * definition.rateCentsPerAcre),
          );
          const poolRemaining =
            state.programsState?.funds[baseProgram] ?? definition.poolCents;
          const requested = Math.min(
            Math.round(acres * definition.rateCentsPerAcre),
            Math.round((eligibleCostCents * definition.costSharePct) / 100),
            poolRemaining,
          );
          if (requested <= 0) {
            return {
              state,
              code: 'FUNDS_EXHAUSTED',
              data: { programId: baseProgram, poolRemaining },
            };
          }
          const applications = [
            ...(state.programsState?.applications ?? []),
            programId,
          ];
          const funds = {
            ...(state.programsState?.funds ?? {}),
            [baseProgram]: poolRemaining - requested,
          };
          const dueDayRaw = state.clock.day + definition.lagDays;
          const dueDay = ((dueDayRaw - 1) % 365) + 1;
          const dueYearIndex =
            state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
          const item = {
            id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
            dueDay,
            dueYearIndex,
            kind: 'grant_payment',
            amountCents: requested,
            productId: baseProgram,
            quantity: acres,
            unit: 'acre',
          };
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Grant receivable: ${programId}`,
            [
              {
                accountId: 'receivables',
                direction: 'debit',
                amountCents: requested,
              },
              {
                accountId: 'gov_payments',
                direction: 'credit',
                amountCents: requested,
              },
            ],
          );
          return {
            state: {
              ...state,
              ledger,
              programsState: { applications, funds },
              scheduled: [...state.scheduled, item],
            },
            code: 'OK',
            data: {
              programId,
              status: 'approved',
              acres,
              paymentCents: requested,
              dueDay,
              dueYearIndex,
              reimbursementLagDays: definition.lagDays,
            },
          };
        }
        const answers = (input['answers'] ?? input['Answers'] ?? {}) as Record<
          string,
          unknown
        >;
        const election = String(answers['election'] ?? '').toUpperCase();
        const crop = String(answers['crop'] ?? '');
        if (election !== 'ARC' && election !== 'PLC') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { election, reason: 'election must be ARC or PLC' },
          };
        }
        if (crop !== 'corn' && crop !== 'soybean' && crop !== 'winter_wheat') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, reason: 'crop has no base acres' },
          };
        }
        if (state.clock.day > ARC_PLC_DEADLINE_DAY) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: { deadlineDay: ARC_PLC_DEADLINE_DAY },
          };
        }
        const filedAcresRaw =
          answers['filedAcres'] ??
          answers['filed_acres'] ??
          input['filedAcres'];
        const filedAcres =
          typeof filedAcresRaw === 'number' &&
          Number.isFinite(filedAcresRaw) &&
          filedAcresRaw > 0
            ? filedAcresRaw
            : null;
        if (filedAcresRaw !== undefined && filedAcres === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              filedAcres: filedAcresRaw,
              reason: 'filedAcres must be a positive number',
            },
          };
        }
        const key = `arc_plc:${election}:${crop}`;
        let applications = [...(state.programsState?.applications ?? [])];
        if (!applications.includes(key)) applications.push(key);
        if (filedAcres !== null) {
          applications = applications.filter((application) => {
            const parsed = parseAcreageReportKey(application);
            return !(
              parsed !== null &&
              parsed.yearIndex === state.clock.yearIndex &&
              parsed.crop === crop
            );
          });
          applications.push(
            acreageReportKey({
              yearIndex: state.clock.yearIndex,
              crop,
              filedAcres,
            }),
          );
        }
        return {
          state: {
            ...state,
            programsState: {
              applications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            programId,
            election,
            crop,
            status: 'elected',
            ...(filedAcres === null ? {} : { filedAcres }),
          },
        };
      },
    },
  },
];
