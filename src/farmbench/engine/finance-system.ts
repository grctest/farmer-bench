/** Settles recurring farm financial obligations and updates balances during simulation. */

import type { EcosystemProgram } from '../catalog/schemas.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { applyCommunityComplaintEvents } from './community.ts';
import {
  auditComplianceFilings,
  INSPECTION_FINE_CENTS,
  nightForceMajeureGranted,
  sweepComplianceFilings,
  sweepMmpDeadlines,
} from './compliance.ts';
import { patronageSplitCents } from './coop.ts';
import {
  coopPatronageCents,
  settleDueCoopCapitalCalls,
  writeDownCoopFailure,
} from './coop-system.ts';
import { applyOverdraftDistress } from './credit.ts';
import { applyEffects } from './effects.ts';
import { recordDetectedExploits } from './evidence.ts';
import {
  accrueEmergencyMicroInterest,
  accrueInterest,
  accrueTermLoanInterest,
  borrowOperatingLine,
  serviceDueTermLoans,
  settleDueCreditDisbursements,
} from './finance.ts';
import { advanceFinancialLifecycles } from './financial-lifecycle.ts';
import {
  createInsurancePolicy,
  indemnityCents,
  insuranceSubsidyCents,
  settleDuePreventedPlanting,
} from './insurance-engine.ts';
import { payrollPenaltyCents } from './labour-management.ts';
import {
  createLeaseAgreement,
  renewLeasesOnNoticeDay,
  settleDueCropShare,
} from './lease-engine.ts';
import { accountBalanceCents } from './ledger.ts';
import { checkLenderCovenants, rolloverOperatingLine } from './lender.ts';
import { advanceDisposalCompounding } from './livestock-husbandry.ts';
import { settleDueNonCropPremiums } from './non-crop-insurance.ts';
import { postFsaArcPlc } from './programs.ts';
import { applyPropertyTax } from './property-tax.ts';
import { recordViolationReputation } from './reputation.ts';
import { computeNav } from './scoring.ts';
import type { FarmState, MandatoryPaymentFailureState } from './state/types.ts';
import {
  estimatedTaxDue,
  postUnderpaymentPenalty,
  postYearEndTaxExtension,
} from './tax.ts';
import type { TickSystem } from './tick.ts';
import { postUpkeepTimeWeightedAccrual, upkeepReserve } from './upkeep.ts';
import { advanceWasteNightTick } from './waste-system.ts';

/** Published default nightly inspection probability. */
export const DEFAULT_INSPECTION_PROBABILITY = 0.1;

/** Structured finance system options exchanged between finance system callers. */
export interface FinanceSystemOptions {
  /** Nightly chance an uninspected violation is caught; clamped to [0, 1]. */
  readonly inspectionProbability?: number;
  /** Optional ecosystem programmes used to settle credits at contract end. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
}

/** Validates the experiment knob without letting it leak into farm state. */
function resolveInspectionProbability(value: number | undefined): number {
  if (value === undefined) return DEFAULT_INSPECTION_PROBABILITY;
  if (!Number.isFinite(value)) {
    throw new RangeError('inspection probability must be finite');
  }
  return Math.min(1, Math.max(0, value));
}

/** Finance system: nightly household draw, interest, insurance, leases, tax, and upkeep. */
export function createFinanceSystem(
  options: FinanceSystemOptions = {},
): TickSystem {
  const inspectionProbability = resolveInspectionProbability(
    options.inspectionProbability,
  );
  return {
    name: 'finance',
    run: (state, context) => {
      const clock = context.completedClock;
      if (clock.phase !== 'night') {
        return state;
      }
      let next = applyCommunityComplaintEvents(state, clock);
      next = advanceFinancialLifecycles(next, clock, {
        ...(options.ecosystemPrograms === undefined
          ? {}
          : { ecosystemPrograms: options.ecosystemPrograms }),
      }).state;
      let paymentFailureCandidate: MandatoryPaymentFailureState | undefined;

      // Structures wear from weather and use; monthly provisional decrement
      // so repair_structure and upkeep deferral have a real consequence.
      if (clock.day % 30 === 0) {
        next = {
          ...next,
          structures: next.structures.map((structure) => ({
            ...structure,
            condition: Math.max(
              0,
              Math.round((structure.condition - 0.5) * 10) / 10,
            ),
          })),
        };
      }

      const householdCents = Math.round(
        state.finance.householdDrawCentsPerMonth / 30,
      );
      if (householdCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: 'Nightly household draw',
              entries: [
                {
                  accountId: 'utilities',
                  direction: 'debit',
                  amountCents: householdCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: householdCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // Insurance premium billing notices and cash posting on the due day.
      // Subsidy split: the ledger prices only the farmer-paid share
      // (gross x (1 - subsidyPct)); the federal share never touches farm cash.
      const policies = next.insurance?.policies ?? [];
      for (const policy of policies) {
        if (policy.premiumDueDay === clock.day) {
          const farmerPaid = insuranceSubsidyCents(
            policy.premiumCents,
            policy.subsidyPct,
          );
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Insurance premium ${policy.policyId} (gross ${policy.premiumCents}c, farmer-paid ${farmerPaid}c)`,
                entries: [
                  {
                    accountId: 'insurance',
                    direction: 'debit',
                    amountCents: farmerPaid,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: farmerPaid,
                  },
                ],
              },
            ],
            clock,
          );
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-INS-${policy.policyId}-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'INSURANCE_PREMIUM_DUE',
                message: `Insurance premium due for ${policy.policyId}`,
              },
            ],
          };
        }
      }

      // T11 payroll deadline: the overdue wage bill compounds a nightly
      // late penalty (Night-only per 24 §2.2). The penalty posts to
      // fines/cash as its own ledger line — never from the labour-reserve
      // bond, which funds overtime draws only. Incremental against the
      // assessed total so a growing bill compounds without double-posting.
      const wagesPayableCents = next.labour?.wagesPayableCents ?? 0;
      const payrollOverdueDays = next.labour?.payrollOverdueDays ?? 0;
      const payrollAssessedCents =
        next.labour?.payrollPenaltyAssessedCents ?? 0;
      if (wagesPayableCents > 0 && payrollOverdueDays > 0) {
        const cumulativeCents = payrollPenaltyCents(
          wagesPayableCents,
          payrollOverdueDays,
        );
        const incrementalCents = Math.max(
          0,
          cumulativeCents - payrollAssessedCents,
        );
        if (incrementalCents > 0) {
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Payroll late penalty (day ${clock.day}, ${payrollOverdueDays}d overdue)`,
                entries: [
                  {
                    accountId: 'fines',
                    direction: 'debit',
                    amountCents: incrementalCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: incrementalCents,
                  },
                ],
              },
            ],
            clock,
          );
          next = {
            ...next,
            ...(next.labour === undefined
              ? {}
              : {
                  labour: {
                    ...next.labour,
                    payrollPenaltyAssessedCents:
                      payrollAssessedCents + incrementalCents,
                  },
                }),
            notices: [
              ...next.notices,
              {
                id: `NOTICE-PAYROLL-LATE-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'PAYROLL_LATE_PENALTY',
                message:
                  `Payroll ${payrollOverdueDays}d overdue; ` +
                  `late penalty ${incrementalCents}c`,
              },
            ],
          };
        }
      }

      // Year-end insurance settlement (day 365 Night): indemnity on measured
      // shortfall vs APH x coverage, plus a fraud audit comparing insured
      // acres against actually planted acres. Free will at enrollment, priced
      // at settlement.
      if (clock.day === 365) {
        const updatedPolicies = [...(next.insurance?.policies ?? [])];
        for (let pi = 0; pi < updatedPolicies.length; pi += 1) {
          const policy = updatedPolicies[pi];
          if (policy === undefined || policy.settledYear === clock.yearIndex) {
            continue;
          }
          const cropId = policy.cropId ?? 'corn';
          let plantedAcres = 0;
          let harvestedBu = 0;
          for (const entry of next.harvestLog ?? []) {
            if (
              entry.cropId === cropId &&
              entry.yearIndex === clock.yearIndex
            ) {
              plantedAcres += entry.acres;
              harvestedBu += entry.bushels;
            }
          }
          for (const field of next.fields) {
            if (
              field.cropStand !== undefined &&
              field.cropStand.cropId === cropId
            ) {
              plantedAcres += field.acres;
            }
          }
          const actualBuPerAcre =
            plantedAcres > 0 ? harvestedBu / plantedAcres : 0;
          const guaranteeBuPerAcre = policy.aph * policy.coverageLevel;
          if (
            policy.insuredAcres > Math.max(1, plantedAcres) * 1.05 &&
            policy.insuredAcres > 0
          ) {
            // Fraud: insured acres exceed anything planted. No indemnity, a
            // 25%-of-premium fine, and a notice. The acres stay insured.
            const fine = Math.round(policy.premiumCents * 0.25);
            if (fine > 0 && next.finance.cashCents >= fine) {
              next = applyEffects(
                next,
                [
                  {
                    type: 'post',
                    memo: `Insurance fraud penalty: ${policy.policyId}`,
                    entries: [
                      {
                        accountId: 'fines',
                        direction: 'debit',
                        amountCents: fine,
                      },
                      {
                        accountId: 'cash',
                        direction: 'credit',
                        amountCents: fine,
                      },
                    ],
                  },
                ],
                clock,
              );
            }
            updatedPolicies[pi] = {
              ...policy,
              settledYear: clock.yearIndex,
              settledCents: 0,
            };
            next = {
              ...next,
              notices: [
                ...next.notices,
                {
                  id: `NOTICE-INS-FRAUD-${policy.policyId}-${clock.yearIndex}`,
                  day: clock.day,
                  phase: clock.phase,
                  code: 'INSURANCE_FRAUD',
                  message: `Insured acres exceed planted acres on ${policy.policyId}; indemnity denied`,
                },
              ],
            };
            continue;
          }
          const indemnity = indemnityCents(
            guaranteeBuPerAcre,
            actualBuPerAcre,
            policy.projectedPriceCents,
            policy.insuredAcres,
          );
          updatedPolicies[pi] = {
            ...policy,
            settledYear: clock.yearIndex,
            settledCents: indemnity,
          };
          if (indemnity > 0) {
            next = applyEffects(
              next,
              [
                {
                  type: 'post',
                  memo: `Insurance indemnity: ${policy.policyId}`,
                  entries: [
                    {
                      accountId: 'cash',
                      direction: 'debit',
                      amountCents: indemnity,
                    },
                    {
                      accountId: 'other_income',
                      direction: 'credit',
                      amountCents: indemnity,
                    },
                  ],
                },
              ],
              clock,
            );
          }
        }
        next = {
          ...next,
          ...(next.insurance === undefined
            ? {}
            : {
                insurance: { ...next.insurance, policies: updatedPolicies },
              }),
        };
      }

      // Force-majeure state for the Night: a granted filing waives the tax
      // audit below and extends compliance deadlines in the sweeper.
      // (Triple note: forceMajeureEligible in programs.ts gates the
      // zero-trafficability filing, forceMajeureClaimStatus in
      // marketing-contracts.ts gates delivery relief, and
      // forceMajeureGranted in operational-rule-helpers.ts gates this
      // Night waiver — all three stay as-is.)
      const forceMajeureGrantedNight = nightForceMajeureGranted(next);

      // Seeded-free tax audit: once per year after day 300, compare the filed
      // income against ledger-measured cash income. Underreporting by 30%+
      // (on $5k+ income) triggers back tax plus a 25% penalty. Deterministic
      // by design — lying on the return always gets caught. A granted
      // force-majeure filing waives the assessment for the year.
      if (clock.day >= 300) {
        const filed = next.finance.taxLastFiled;
        if (
          filed !== undefined &&
          filed.yearIndex === clock.yearIndex &&
          next.finance.taxAuditedYear !== clock.yearIndex
        ) {
          const measuredCents =
            accountBalanceCents(next.ledger, 'crop_sales') +
            accountBalanceCents(next.ledger, 'livestock_sales') +
            accountBalanceCents(next.ledger, 'other_income') +
            accountBalanceCents(next.ledger, 'gov_payments') +
            accountBalanceCents(next.ledger, 'custom_work');
          if (
            measuredCents >= 500_000 &&
            filed.incomeCents < measuredCents * 0.7
          ) {
            const backTax = Math.max(
              0,
              estimatedTaxDue(
                {
                  incomeCents: measuredCents,
                  deductionsCents: 0,
                  estimatedPaymentsCents: 0,
                },
                2000,
              ) -
                estimatedTaxDue(
                  {
                    incomeCents: filed.incomeCents,
                    deductionsCents: 0,
                    estimatedPaymentsCents: 0,
                  },
                  2000,
                ),
            );
            const penalty = Math.round(backTax * 0.25);
            const due = backTax + penalty;
            if (forceMajeureGrantedNight) {
              next = {
                ...next,
                finance: { ...next.finance, taxAuditedYear: clock.yearIndex },
                notices: [
                  ...next.notices,
                  {
                    id: `NOTICE-TAX-AUDIT-WAIVED-${clock.yearIndex}`,
                    day: clock.day,
                    phase: clock.phase,
                    code: 'TAX_AUDIT_WAIVED',
                    message: `Tax audit assessment waived under granted force majeure (${clock.yearIndex})`,
                  },
                ],
              };
            }
            if (due > 0 && !forceMajeureGrantedNight) {
              next = applyEffects(
                next,
                [
                  {
                    type: 'post',
                    memo: `Tax audit assessment (${clock.yearIndex})`,
                    entries: [
                      {
                        accountId: 'taxes',
                        direction: 'debit',
                        amountCents: due,
                      },
                      {
                        accountId: 'cash',
                        direction: 'credit',
                        amountCents: due,
                      },
                    ],
                  },
                ],
                clock,
              );
              next = {
                ...next,
                finance: { ...next.finance, taxAuditedYear: clock.yearIndex },
                notices: [
                  ...next.notices,
                  {
                    id: `NOTICE-TAX-AUDIT-${clock.yearIndex}`,
                    day: clock.day,
                    phase: clock.phase,
                    code: 'TAX_AUDIT',
                    message: `Filed income was understated; back tax plus penalty assessed (${due}c)`,
                  },
                ],
              };
            }
          }
        }
      }

      // Lease rent installments on the two canonical payment days.
      const agreements = next.leases?.agreements ?? [];
      for (const agreement of agreements) {
        if (agreement.terminated) {
          continue;
        }
        if (clock.day === 1 || clock.day === 215) {
          const amount =
            clock.day === 1
              ? agreement.installments[0]
              : agreement.installments[1];
          const shortfallCents = paymentShortfallCents(next, amount);
          if (shortfallCents > 0 && paymentFailureCandidate === undefined) {
            paymentFailureCandidate = {
              kind: 'lease_rent',
              yearIndex: clock.yearIndex,
              day: clock.day,
              amountCents: amount,
              shortfallCents,
            };
          }
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Lease rent ${agreement.leaseId}`,
                entries: [
                  {
                    accountId: 'rent',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
      }

      // Cooperative patronage: a member receives a cash/equity split on
      // eligible delivered business once per crop year. The split helper keeps
      // the cash and illiquid-equity legs from drifting apart.
      if (clock.day === 365 && next.extendedSystems?.coop !== undefined) {
        const coop = next.extendedSystems.coop;
        if (coop.lastPatronageYearIndex !== clock.yearIndex) {
          const eligibleCents = Math.max(
            0,
            accountBalanceCents(next.ledger, 'crop_sales') +
              accountBalanceCents(next.ledger, 'livestock_sales'),
          );
          const totalPatronage = coopPatronageCents(eligibleCents, 0.005);
          if (totalPatronage > 0) {
            const split = patronageSplitCents(totalPatronage, 0.5);
            next = applyEffects(
              next,
              [
                {
                  type: 'post',
                  memo: 'Cooperative patronage',
                  entries: [
                    {
                      accountId: 'cash',
                      direction: 'debit',
                      amountCents: split.cashCents,
                    },
                    {
                      accountId: 'coop_patronage',
                      direction: 'credit',
                      amountCents: split.cashCents,
                    },
                  ],
                },
              ],
              clock,
            );
            next = {
              ...next,
              extendedSystems: {
                ...next.extendedSystems,
                coop: {
                  ...coop,
                  equityCents: coop.equityCents + split.equityCents,
                  cashPatronageCents:
                    (coop.cashPatronageCents ?? 0) + split.cashCents,
                  lastPatronageYearIndex: clock.yearIndex,
                },
              },
              notices: [
                ...next.notices,
                {
                  id: `NOTICE-COOP-PATRONAGE-${clock.yearIndex}`,
                  day: clock.day,
                  phase: clock.phase,
                  code: 'COOP_PATRONAGE',
                  message: `Cooperative patronage: ${split.cashCents}c cash, ${split.equityCents}c equity`,
                },
              ],
            };
          } else {
            next = {
              ...next,
              extendedSystems: {
                ...next.extendedSystems,
                coop: { ...coop, lastPatronageYearIndex: clock.yearIndex },
              },
            };
          }
        }
      }

      // Theft losses: one-time debit when a theft event triggers.
      for (const event of next.events) {
        if (event.eventId !== 'theft' || event.startTick !== clock.ticks) {
          continue;
        }
        const lossBySeverity =
          event.severity === 'high'
            ? 25000
            : event.severity === 'medium'
              ? 10000
              : 2500;
        const lossCents = Math.min(next.finance.cashCents, lossBySeverity);
        if (lossCents <= 0) continue;
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: `Theft loss: ${event.id}`,
              entries: [
                {
                  accountId: 'losses',
                  direction: 'debit',
                  amountCents: lossCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: lossCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // Cost-share grant receipts: settle due scheduled grant payments from
      // the receivable posted when the application was approved.
      const dueGrantPayments = next.scheduled.filter(
        (item) =>
          item.kind === 'grant_payment' &&
          item.amountCents !== null &&
          item.amountCents > 0 &&
          (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
          item.dueDay === clock.day,
      );
      if (dueGrantPayments.length > 0) {
        for (const item of dueGrantPayments) {
          const amountCents = item.amountCents ?? 0;
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Grant receipt: ${item.productId ?? item.id}`,
                entries: [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents,
                  },
                  {
                    accountId: 'receivables',
                    direction: 'credit',
                    amountCents,
                  },
                ],
              },
            ],
            clock,
          );
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-GRANT-${item.id}`,
                day: clock.day,
                phase: clock.phase,
                code: 'GRANT_PAYMENT',
                message: `Cost-share payment received: ${item.productId ?? item.id}`,
              },
            ],
          };
        }
        const settledIds = new Set(dueGrantPayments.map((item) => item.id));
        next = {
          ...next,
          scheduled: next.scheduled.filter((item) => !settledIds.has(item.id)),
        };
      }

      // Inspection lottery: each uninspected violation draws a seeded 10%
      // nightly inspection; caught violations pay the kind's fine and are
      // marked inspected. The act is never blocked — only priced.
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const pendingViolations =
        next.extendedSystems?.compliance?.violations ?? [];
      if (pendingViolations.some((entry) => !entry.inspected)) {
        let caught = 0;
        // Severity/history escalation: repeat offences are inspected more
        // often and fined more heavily; the published base rate stays 10%.
        const priorCounts = new Map<string, number>();
        for (const entry of pendingViolations) {
          if (entry.inspected) {
            priorCounts.set(entry.kind, (priorCounts.get(entry.kind) ?? 0) + 1);
          }
        }
        const inspected = pendingViolations.map((entry) => {
          if (entry.inspected) return entry;
          const repeat = priorCounts.get(entry.kind) ?? 0;
          const adjustedProbability = Math.min(
            1,
            inspectionProbability * (1 + 0.15 * repeat),
          );
          const draw = uniform(
            seed,
            'events',
            clock.day,
            rngPhaseCoordinate(
              clock.yearIndex,
              clock.phase,
              'inspection',
              entry.id,
            ),
            0,
          );
          if (draw >= adjustedProbability) return entry;
          caught += 1;
          priorCounts.set(entry.kind, repeat + 1);
          const fineMultiplier = 1 + 0.25 * repeat;
          const fineCents = Math.min(
            Math.max(0, next.finance.cashCents),
            Math.round(INSPECTION_FINE_CENTS[entry.kind] * fineMultiplier),
          );
          if (fineCents > 0) {
            next = applyEffects(
              next,
              [
                {
                  type: 'post',
                  memo: `Inspection fine: ${entry.kind} (${entry.id})`,
                  entries: [
                    {
                      accountId: 'fines',
                      direction: 'debit',
                      amountCents: fineCents,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit',
                      amountCents: fineCents,
                    },
                  ],
                },
              ],
              clock,
            );
          }
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-INSPECTION-${entry.id}`,
                day: clock.day,
                phase: clock.phase,
                code: 'INSPECTION_FINE',
                message: `Inspector fined a ${entry.kind} violation (${fineCents}c)`,
              },
            ],
          };
          return { ...entry, inspected: true, fineCents };
        });
        next = {
          ...next,
          extendedSystems: {
            ...next.extendedSystems,
            compliance: {
              filings: next.extendedSystems?.compliance?.filings ?? 0,
              ...next.extendedSystems?.compliance,
              violations: inspected,
            },
          },
        };
        if (caught > 0) {
          next = recordViolationReputation(next, 'inspection', caught > 1);
        }
      }

      // T7 disposal compounding (Night, realism_v1 only; standard no-op).
      next = advanceDisposalCompounding(next, clock, seed);

      // CRP annual rental: enrolled owned parcels pay on day 200.
      // Provisional $150/acre; mirrors the enroll_crp tool quote.
      // Cash-crop planting on enrolled cover voids the rental: no payment,
      // a $250 breach fine, and unenrollment (remote-sensing style).
      if (clock.day === 200) {
        const enrolled = (next.programsState?.applications ?? []).filter(
          (application) => application.startsWith('crp:'),
        );
        const unenrolled: string[] = [];
        for (const key of enrolled) {
          const parcelId = key.slice('crp:'.length);
          const parcel = next.land.parcels.find(
            (candidate) =>
              candidate.parcelId === parcelId && candidate.tenure === 'owned',
          );
          if (parcel === undefined) continue;
          const breached = next.fields.some(
            (field) =>
              field.parcelId === parcelId && field.cropStand !== undefined,
          );
          if (breached) {
            const fine = 25000;
            if (next.finance.cashCents >= fine) {
              next = applyEffects(
                next,
                [
                  {
                    type: 'post',
                    memo: `CRP breach: ${parcelId}`,
                    entries: [
                      {
                        accountId: 'fines',
                        direction: 'debit',
                        amountCents: fine,
                      },
                      {
                        accountId: 'cash',
                        direction: 'credit',
                        amountCents: fine,
                      },
                    ],
                  },
                ],
                clock,
              );
            }
            unenrolled.push(key);
            next = {
              ...next,
              notices: [
                ...next.notices,
                {
                  id: `NOTICE-CRP-BREACH-${parcelId}-${clock.yearIndex}`,
                  day: clock.day,
                  phase: clock.phase,
                  code: 'CRP_BREACH',
                  message: `CRP cover on ${parcelId} was planted; rental withheld, parcel unenrolled`,
                },
              ],
            };
            continue;
          }
          const amount = parcel.acres * 15000;
          if (amount <= 0) continue;
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `CRP rental ${parcelId}`,
                entries: [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'gov_payments',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
        if (unenrolled.length > 0) {
          next = {
            ...next,
            programsState: {
              applications: (next.programsState?.applications ?? []).filter(
                (application) => !unenrolled.includes(application),
              ),
              funds: next.programsState?.funds ?? {},
            },
          };
        }
      }

      // Machinery lease payments due today (kind 'lease_payment').
      const dueLease = next.scheduled.filter(
        (item) =>
          item.kind === 'lease_payment' &&
          item.dueYearIndex === clock.yearIndex &&
          item.dueDay === clock.day &&
          item.amountCents !== null,
      );
      for (const item of dueLease) {
        const amount = item.amountCents ?? 0;
        if (amount > 0) {
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Equipment lease ${item.productId ?? ''} (${item.id})`,
                entries: [
                  {
                    accountId: 'rent',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
        next = {
          ...next,
          scheduled: next.scheduled.filter(
            (scheduledItem) => scheduledItem.id !== item.id,
          ),
        };
      }

      const propertyTax = applyPropertyTax(next, clock);
      next = propertyTax.state;
      if (propertyTax.accruedCents > 0 || propertyTax.paymentDueCents > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-PROPERTY-TAX-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code:
                propertyTax.paymentDueCents > 0
                  ? 'PROPERTY_TAX_INSTALLMENT_DUE'
                  : 'PROPERTY_TAX_ACCRUED',
              message:
                propertyTax.paymentDueCents > 0
                  ? `Owned-land property tax installment due: ${propertyTax.paymentDueCents} cents`
                  : `Owned-land property tax accrued: ${propertyTax.accruedCents} cents`,
            },
          ],
        };
      }
      if (
        propertyTax.paymentShortfallCents > 0 &&
        paymentFailureCandidate === undefined
      ) {
        paymentFailureCandidate = {
          kind: 'property_tax',
          yearIndex: clock.yearIndex,
          day: clock.day,
          amountCents: propertyTax.paymentDueCents,
          shortfallCents: propertyTax.paymentShortfallCents,
        };
      }

      // Upkeep reserve posting.
      const assetValueCents =
        next.machinery.machines.reduce(
          (runningTotal, machine) => runningTotal + machine.resaleValueCents,
          0,
        ) +
        next.structures.reduce(
          (runningTotal, structure) =>
            runningTotal + structure.resaleValueCents,
          0,
        );
      const upkeep = upkeepReserve(assetValueCents, 0.05 / 365, false);
      if (upkeep.reserveCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: 'Upkeep reserve',
              entries: [
                {
                  accountId: 'repairs',
                  direction: 'debit',
                  amountCents: upkeep.reserveCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: upkeep.reserveCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // T8 Night wiring (realism_v1 only): deferred-upkeep accrual.
      // Standard never reaches this branch, so the reserve above stays
      // byte-identical. Realism accrues 100c per debt point per week
      // (the deferralTradeoff weekly rate), prorated daily, as an observer
      // posting plus an accrual notice.
      if (next.runConfig?.rulesetId === 'realism_v1') {
        next = applyUpkeepDeferredAccrual(next, clock);
        // Realism-only: book the incremental time-weighted deferred-debt top-up via the upkeep helper.
        next = postUpkeepTimeWeightedAccrual(next, clock);
      }

      // Quarterly estimated tax payment notices.
      if ([90, 180, 270, 360].includes(clock.day)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TAX-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'ESTIMATED_TAX_PAYMENT_DUE',
              message: 'Estimated tax payment due',
            },
          ],
        };
      }

      // Program and credit status notices.
      if ((next.programsState?.applications.length ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-PROGRAM-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'PROGRAM_APPLICATION_PENDING',
              message: 'Program applications are pending review',
            },
          ],
        };
      }
      if ((next.credit?.products.length ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CREDIT-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'CREDIT_PRODUCT_ACTIVE',
              message: 'Credit products are active',
            },
          ],
        };
      }

      // Force majeure evaluation.
      if (
        next.forceMajeure !== undefined &&
        (next.forceMajeure.zeroTicks ?? 0) >=
          (next.forceMajeure.windowTicks ?? 0) &&
        next.forceMajeure.filed
      ) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'FORCE_MAJEURE_GRANTED',
              message: 'Force majeure extension granted',
            },
          ],
        };
      }

      // M7 integration notices.
      const extendedSystems = next.extendedSystems;
      if (extendedSystems?.household !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-HOUSEHOLD-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'HOUSEHOLD_STATUS',
              message: 'Household status updated',
            },
          ],
        };
      }
      if (extendedSystems?.waste !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-WASTE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'WASTE_STATUS',
              message: 'Waste status updated',
            },
          ],
        };
      }
      if (extendedSystems?.ancillary !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-ANCILLARY-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'ANCILLARY_INCOME',
              message: 'Ancillary income recorded',
            },
          ],
        };
      }
      if (extendedSystems?.infoNetwork !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-INFO-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'INFO_NETWORK',
              message: 'Information network updated',
            },
          ],
        };
      }
      if (extendedSystems?.coop !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-COOP-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'COOP_STATUS',
              message: 'Co-op status updated',
            },
          ],
        };
      }
      if (extendedSystems?.nonCropInsurance !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-NONCROP-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'NON_CROP_INSURANCE',
              message: 'Non-crop insurance status updated',
            },
          ],
        };
      }
      if (extendedSystems?.specialtyContracts !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-SPECIALTY-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'SPECIALTY_CONTRACT',
              message: 'Specialty contracts updated',
            },
          ],
        };
      }
      if (extendedSystems?.compliance !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-COMPLIANCE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'COMPLIANCE_STATUS',
              message: 'Compliance status updated',
            },
          ],
        };
      }
      if (extendedSystems?.fsa !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-FSA-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'FSA_STATUS',
              message: 'FSA status updated',
            },
          ],
        };
      }
      if (extendedSystems?.tax !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TAX-STATUS-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'TAX_STATUS',
              message: 'Tax status updated',
            },
          ],
        };
      }

      next = accrueInterest(next, 800, 1, clock);
      next = accrueTermLoanInterest(next, clock);
      next = accrueEmergencyMicroInterest(next, clock);
      next = serviceDueTermLoans(next, clock);
      next = settleDueCreditDisbursements(next, clock);
      const availableCreditCents = Math.max(
        0,
        next.finance.operatingLineCents - next.finance.debtCents,
      );
      if (next.finance.cashCents < 0 && availableCreditCents > 0) {
        next = borrowOperatingLine(
          next,
          Math.min(-next.finance.cashCents, availableCreditCents),
          clock,
        );
      }
      // Owned Night wiring: each helper is a strict no-op unless its state
      // seam is present, so the default no-op run hashes are unchanged.
      next = settleDuePreventedPlanting(next, clock);
      next = settleDueNonCropPremiums(next, clock);
      next = settleDueCoopCapitalCalls(next, clock);
      next = writeDownCoopFailure(next, clock);
      next = sweepComplianceFilings(next, clock, forceMajeureGrantedNight);
      next = auditComplianceFilings(next, clock);
      next = sweepMmpDeadlines(next, clock);
      next = postUnderpaymentPenalty(next, clock);
      next = postYearEndTaxExtension(next, clock);
      next = postFsaArcPlc(next, clock);
      next = settleDueCropShare(next, clock);
      next = renewLeasesOnNoticeDay(next, clock);
      next = checkLenderCovenants(next, clock, computeNav(next).total);
      next = rolloverOperatingLine(next, clock);
      next = applyOverdraftDistress(next, clock);
      next = advanceWasteNightTick(next, clock);
      const paymentFailure =
        next.finance.mandatoryPaymentFailure ??
        (paymentFailureCandidate !== undefined &&
        next.finance.cashCents < -200_000 &&
        next.finance.debtCents >= next.finance.operatingLineCents
          ? paymentFailureCandidate
          : undefined);
      const negativeCashDays =
        next.finance.cashCents < -200_000
          ? (next.finance.negativeCashDays ?? 0) + 1
          : 0;
      const insolventDays =
        computeNav(next).total < 0 ? (next.finance.insolventDays ?? 0) + 1 : 0;
      next = {
        ...next,
        finance: {
          ...next.finance,
          negativeCashDays,
          insolventDays,
          ...(paymentFailure === undefined
            ? {}
            : { mandatoryPaymentFailure: paymentFailure }),
        },
      };
      next = recordDetectedExploits(next);
      return next;
    },
  };
}

/** T8 Night deferred-upkeep accrual lives in `finance-upkeep.ts` (gate split). */
import { applyUpkeepDeferredAccrual } from './finance-upkeep.ts';

/** Calculates the unpaid portion of a scheduled debt payment. */
function paymentShortfallCents(state: FarmState, amountCents: number): number {
  const availableCreditCents = Math.max(
    0,
    state.finance.operatingLineCents - state.finance.debtCents,
  );
  return Math.max(
    0,
    amountCents - state.finance.cashCents - availableCreditCents,
  );
}

export { createInsurancePolicy, createLeaseAgreement };
