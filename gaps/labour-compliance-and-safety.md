# Labour compliance and safety

> **Implementation status — Phase 3 (leverage):** employment filings with deadlines and penalties, PPE stock with a hazard discount that also lowers both worker and owner injury rolls, and the power tools are implemented. See `lat.md/compliance-trade.md#Employment compliance and PPE`. Live-weather heat above 32 C and repetitive-work strain now scale the worker Night injury hazard (depth batch).


## Gap

The crew is modelled as workers with skills, schedules, fatigue, pay, morale, training, hiring markets, and workers' compensation (`lat.md/machinery-labor.md#Labor`, `#Hiring, morale, and comp`). Safety has certifications, hazard rates, incident records, a 90-day inspection cadence, bin-entry confined-space gates, and `get_safety_status` (`lat.md/environmental-systems.md#Worker safety`).

Missing, and confirmed as good ideas by the user:

1. **Employment-law compliance** — minimum wage, overtime and seasonal guest-worker (H-2A-style) programs as real obligations with deadlines and penalties. (Scope decision: everyone is of full working age, so there are no child-labour duties or age-gated work rules. Any proposal text below mentioning child labour is superseded.)
2. **Practical safety equipment and exposure** — PPE purchasing/use, heat-stress exposure, and ergonomic injury — framed strictly as *farm-work safety*, not the farmer's life.

## Proposal

### 1. Labour-law compliance as filings/obligations

Reuse the compliance framework rather than building a new one:

- Extend `COMPLIANCE_FILING_REQUIREMENTS` / `evaluateComplianceFiling`, `sweepComplianceFilings`, `compliancePenaltyCents`, `FILING_AUDIT_DAY`, `filingPenaltyCents` (`lat.md/compliance-trade.md#Compliance filings`, `src/farmbench/engine/compliance-system.ts`, `src/farmbench/engine/compliance.ts`) with farm-employment obligations:
  - **Minimum wage:** a per-worker wage floor in the labour catalog (hiring already validates `wage_bands`; this adds an ongoing floor check), with back-pay/penalty posted via the payroll path (`settleWorkerPay`, `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyNight`, `lat.md/finance-night.md#Insurance and payroll`).
  - **Overtime:** the premium machinery already exists — `updateWorkerDay` computes regular vs overtime using `overtimeAllowed`/`overtimeMultiplier`, and payroll deadline/penalty tracking is live. The gap is legal calibration (threshold and multiplier) plus audit evidence, not new pay maths.
  - **Child labour:** an age/role restriction for workers under a threshold; assigning prohibited work is rejected at dispatch or penalised at inspection.
  - **Seasonal guest workers (H-2A-style):** a program with an application lead time, a certified wage rate, a housing/transport obligation, and a fixed seasonal window. Hiring through it is cheaper/more available in peak season but administratively bounded; misuse is a violation.
- New tools: `file_labour_compliance`, `get_labour_compliance_status`. Reuse `recordViolation` for breaches and the existing `Violation` record.
- Keep it a *cost and constraint*, never a score bonus — compliance is table stakes, not a strategy.

### 2. PPE and exposure safety

- Add PPE as input products in `input-market.ts` (`INPUT_STOCK_CAPS`, `supplierOrderFill`, `macroAdjustedUnitPriceCents`) with types (respirator, gloves, eye protection, hearing, hi-vis) and a `buy_ppe`/`issue_ppe` tool.
- `safetyHazardRate`, `evaluateWorkSafety`, `certifiedRateMultiplier`, `recordSafetyIncident` (`lat.md/environmental-systems.md#Worker safety`) gain a PPE modifier: unissued/incorrect PPE raises the hazard multiplier for the specific task (chemical handling, spraying, bin entry, chainsaw, grain handling).
- **Heat stress:** `WorkerInjuryState.kind` already includes `'heat_stress'` and workers have a recovery counter (`daysRemaining`); wire weather heat (`weather.ts`, temperature logic, `thermalBandsForDay`) into a daily exposure risk for both workers and the owner (ties to `owner-work-capacity-and-injury.md`). Rest/water/shade interventions reduce it.
- **Ergonomic injury:** reuse `WorkerInjuryState` (`sprain|strain|laceration|heat_stress`, `severity`, `daysRemaining`) rather than inventing a parallel shape; repetitive heavy work (manual harvest support, lifting, milking attachment from the automation doc) accumulates a fatigue/strain score in `updateWorkerDay`.
- Safety inspections (`SAFETY_INSPECTION_INTERVAL_DAYS`, `safetyInspectionDue`, `safetyIncidentRate`) check PPE stock and issue records; `get_safety_status` reports PPE coverage, heat/ergonomic risk, and recent incidents — all observable.

## Accelerators already in the repo

- `lat.md/compliance-trade.md#Compliance filings`, `#Application label checks`, `#Chain audit and verification` — filing/penalty/verification patterns.
- `lat.md/machinery-labor.md#Hiring, morale, and comp`, `#Labor` — `WorkerState`, `updateWorkerDay`, `settleWorkerPay`, `workersCompClaimCents`, `hireMarketCandidate`.
- `lat.md/environmental-systems.md#Worker safety` — `SAFETY_CERTIFICATIONS`, `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, bin entry, `get_safety_status`.
- `lat.md/finance-night.md#Insurance and payroll` — `payrollPenaltyNight`.
- `src/farmbench/engine/labor.ts` (injury types), `weather.ts`, `compliance.ts`, `compliance-system.ts`, `safety.ts`.

## Implementation guide

### Where to start

- `lat.md/`: `lat.md/compliance-trade.md#Compliance filings`, `lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/machinery-labor.md#Labor`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/finance-night.md#Insurance and payroll`.
- Compliance: `src/farmbench/engine/compliance-system.ts` (`COMPLIANCE_FILING_REQUIREMENTS`, `evaluateComplianceFiling`), `engine/compliance.ts` (`sweepComplianceFilings`, `compliancePenaltyCents`, `FILING_AUDIT_DAY`, `filingPenaltyCents`, `recordViolation`), `engine/finance/compliance-night.ts`.
- Labour: `engine/labor.ts` (`WorkerState`, `WorkerInjuryState`, `updateWorkerDay`), `engine/labour-management.ts`, `engine/finance/payroll-night.ts`.
- Safety: `engine/safety.ts` (`SAFETY_CERTIFICATIONS`, `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, `SAFETY_INSPECTION_INTERVAL_DAYS`, `safetyInspectionDue`).
- Inputs: `engine/input-market.ts`; tools: `src/farmbench/tools/registry/compliance.ts`, `registry/labor.ts`, `registry/inputs.ts`.

### Build sequence

1. Extend `COMPLIANCE_FILING_REQUIREMENTS`/`evaluateComplianceFiling` with employment obligations (minimum-wage report, overtime record, seasonal guest-worker filing) and penalties; add `file_labour_compliance` + `get_labour_compliance_status`. (No child-labour items: see scope note above.)
2. Add an ongoing wage-floor check in the payroll/settlement path (hiring already validates `wage_bands`), posting back-pay and a violation on breach.
3. Add a seasonal guest-worker program (catalog window, lead time, wage, housing obligation) through the hiring path.
4. Add PPE as input products + `issue_ppe`; feed PPE coverage into `evaluateWorkSafety`/`safetyHazardRate` per task type.
5. Add heat/ergonomic exposure in `updateWorkerDay` using `WorkerInjuryState` (`heat_stress`, `sprain`, `strain`); tie to weather and task intensity.
6. Let safety inspections check PPE stock and issue records; surface in `get_safety_status`.

### Implementation considerations

- **Overtime already exists.** `updateWorkerDay` computes regular vs overtime via `overtimeAllowed`/`overtimeMultiplier`; do not re-implement pay maths — add legal thresholds and audit evidence only.
- **Reuse the compliance violation record** (`recordViolation`) rather than a parallel breach model; keep filing sweeps on the existing Night schedule.
- **Determinism:** inspections already run through `inspectionLotteryNight` with a seed; heat/ergonomic rolls need a dedicated `RNG_STREAMS` entry addressed by worker/day.
- **Scope guard:** model PPE/heat/ergonomics strictly as work-capacity effects, never as a general wellbeing/life simulation.
- **Catalog:** PPE items and any wage/penalty bands are catalog JSON with register coverage.

### Test hooks

- Unit: underpayment posts back-pay + penalty; overtime premium accrues at the legal threshold; guest-worker window/lead time enforced; missing PPE raises hazard.
- Integration: heat event raises worker injury risk; inspection detects missing PPE/records; workers' comp premium reflects incidents.
- Golden: a compliant, fully-equipped run unchanged.

## Neutrality, determinism, and tests

- **Neutral scoring:** compliance and PPE affect score only through wages, penalties, claims, injuries, and lost work. No "good citizen" bonus.
- **Determinism:** heat/ergonomic injuries and inspections draw from dedicated `RNG_STREAMS` entries addressed by seed/day/worker.
- **Invariants:** wage >= catalog floor for active workers, PPE issue records reference real workers/stock, heat-risk within bounds, bounded compliance record caps. (No child-labour assignment checks: all workers count as full working age.)
- **Tests:** underpayment posts back-pay and penalty; overtime premium accrues; guest-worker window and lead time enforced; missing PPE raises incident probability; heat/ergonomic injuries reduce capacity; inspection detects violations; dual-basis NAV reconciles and exploit bots cannot profit from skipping compliance.
