# 06 — Employment

## Persona intent checked here

File the three employment records before their deadlines, pay payroll before the 7-day deadline, carry workers-comp cover on the crew, and see the fines/premiums/claims move cash and NAV once.

## Tools, schema and registration

| Public tool | Provider schema keys | Phase | Handler → engine |
|---|---|---|---|
| `file_labour_compliance` | `action`, `filing_id`/`filingId` | M/A/E | `complianceToolEntries` (`compliance.ts:941`) → `fileLabourFiling` (`labour-compliance.ts:268`) |
| `buy_ppe` | `ppe_id`/`ppeId`, `quantity` | M/A/E | `compliance.ts:972` → `buyPPE` (stage 03) |
| `get_labour_compliance_status` | `action` (+ filters) | `*` | `compliance.ts:1002` |
| `pay_payroll` | `amount_cents`/`amountCents` (+ shared vocab) | M/A/E | `laborPayrollToolEntries` (`labor-payroll.ts:19`) |
| `set_workers_comp` | `workerId`, `covered`/`workersComp`/`workersCompCovered` | M/A/E | `labor-payroll.ts:224` |
| `schedule_safety_inspection` / `complete_safety_inspection` | `dueDay`, `itemId`/`item_id` | M/A/E | `labor.ts:2209,2290` |
| `manage_workforce action=hire` | `action`, `role`, `skill`, `hourlyWageCents`, … | M/A/E | `workforce.ts:37` → `hire_worker` handler |

## Deadlines and penalties

- `LABOUR_FILING_REQUIREMENTS` (`labour-compliance.ts:52`): `minimum_wage_report` day 60 (1,500c/day, 45,000 cap), `pesticide_applicator_filing` day 90 (2,000/day, 60,000 cap), `guest_worker_plan` day 120 (2,000/day, 50,000 cap). `LABOUR_FOLLOW_UP_DAYS = 2` → a follow-up of `min(cap, 2 * daily)`.
- `fileLabourFiling` prices lateness immediately (`compliancePenaltyCents`), deduplicates per `(filingId, yearIndex)` with `ALREADY_FILED`, caps the record collection at `MAX_LABOUR_FILINGS = 30`, and posts the penalty to `fines`/`cash`.
- `advanceLabourComplianceNight` (`labour-compliance.ts:376`) is called from `runNightDomainPasses` (`labor-system.ts:588`) on both hired and owner-only paths. It charges one once-per-year follow-up per late filing (the uncovered remainder above the immediate penalty) and, for never-filed obligations, books one capped charge plus a `LABOUR_FILING_OVERDUE` notice naming `file_labour_compliance`.
- `payrollPenaltyNight` (`engine/finance/payroll-night.ts:19`) is the finance-system caller; because the labor pass runs first and writes the `labour_filing_unfiled:` marker, the two never double-charge. It compounds `(1.02)^overdueDays - 1` on the overdue wage bill (`payrollPenaltyCents`, `labour-management.ts:785`) incrementally against `payrollPenaltyAssessedCents`.
- Payroll deadline is 7 days (`PAYROLL_DEADLINE_DAYS = 7`); `pay_payroll` settles `wagesPayableCents` (including a partial amount, validated against the bill) and posts the covered share's 6 % `workersCompPremiumCents` (`labour-management.ts:801`) to `insurance`/`cash` as a second balanced line. A second call cannot move cash again once the bill is zero.

## Workers' compensation

- `workersCompClaimCents` (`labour-management.ts:813`) = medical (`minor 15,000` / `major 60,000`) + `dailyWage * daysLost * 2/3`; `workersCompFarmCostCents` charges the 5,000c deductible when covered, else the full claim. The Night labour pass books the claim to `insurance`/`cash` and emits `WORKER_COMP_CLAIM` (`labor-system.ts:1050-1095`).
- Cover defaults to covered at hire (`workersCompCovered` defaults true in `labor.ts` and `labor-payroll.ts`); `set_workers_comp` flips it per hand, rejecting the `CONTRACTOR` pseudo-worker.

## Remaining defects

- **F-03**: `get_safety_status` (and the notice filter) does not publish worker injury, comp coverage or comp-claim state; only `get_observation.readiness.crew[].injury` does.
- **F-05**: `labourFilingAnnualLiabilityCents` / `fileLabourFiling` report `initial + followUp`, while the Night pass only charges `followUp - initial` — a 1-day-late minimum-wage filing is previewed at 4,500c but actually settles 3,000c.
- **F-04**: the `safetyInspectionDue` interval helper has no production caller; the observation deadline uses a fixed year marker and points at `get_safety_status`, which does not report inspection state.
- **F-06**: the dispatcher's `EXTERNAL_LABOR_GATED_TOOLS` set (`tool-codes.ts:96`) contains `hire_worker` but not `manage_workforce`; since the shared hire handler does not call `externalLaborAllowed`, `manage_workforce action=hire` still hires when `allowExternalLabor = false`.
- **F-07**: `schedule_safety_inspection` is idempotent only for the same `(yearIndex, dueDay)`; re-booking a different day (or re-booking after a completion) charges the 5,000c fee again.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| Filing IDs, deadlines, daily penalty and cap | `engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` (52) | source-verified |
| Late filing penalty charged immediately, once per year | `engine/labour-compliance.ts#fileLabourFiling` (268) | source-verified |
| Night follow-up and unfiled obligation charge | `engine/labour-compliance.ts#advanceLabourComplianceNight` (376) | source-verified |
| Night caller order prevents double charge | `engine/labor-system.ts` (588), `engine/finance/payroll-night.ts` (19) | source-verified |
| Payroll deadline, compounding penalty and `pay_payroll` | `engine/labour-management.ts#payrollPenaltyCents` (785); `tools/registry/labor-payroll.ts` (19) | source-verified |
| Comp premium and claim pricing | `engine/labour-management.ts#workersCompPremiumCents` (801), `#workersCompClaimCents` (813) | source-verified |
| Claim settled at Night with a `WORKER_COMP_CLAIM` notice | `engine/labor-system.ts` (1050–1095) | source-verified |
| Liability preview overstates actual follow-up | `labour-compliance.ts#labourFilingAnnualLiabilityCents`, `#advanceLabourComplianceNight` | source-verified |
| `manage_workforce` bypasses the external-labor gate | `tools/tool-codes.ts` (96), `runner/dispatcher.ts` (1236), `tools/registry/workforce.ts` (37) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass.
- **Executed / effective**: pass — filings, payroll and claims persist and settle.
- **Observable**: partial (F-03, F-04, F-05).
- **Settled / durable**: pass — once-keyed/incremental posting, bounded collections, cap respected; ledger balanced.
- **Repeatability**: a second filing per year is rejected (`ALREADY_FILED`); a second `pay_payroll` is rejected once the bill is zero.
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot ("Remaining defects" F-03/F-04/F-05/F-06/F-07 are now all implemented and verified):
- F-03: `get_safety_status` publishes worker injury/illness, comp cover, claims and widened notices.
- F-04: `safetyInspectionDue` drives the deadline sweep and `get_safety_status.inspection` discloses due/completed state plus booking/completing tools.
- F-05: filing liability preview equals the final ledger settlement.
- F-06: `manage_workforce action=hire` is gated by `externalLaborAllowed` (handler and dispatcher).
- F-07: `schedule_safety_inspection` is per-crop-year idempotent (pending item or completion marker → zero-cost no-op).

