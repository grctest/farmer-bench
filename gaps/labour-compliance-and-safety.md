# Labour compliance and safety

## Gap

The crew is modelled as workers with skills, schedules, fatigue, pay, morale, training, hiring markets, and workers' compensation (`lat.md/machinery-labor.md#Labor`, `#Hiring, morale, and comp`). Safety has certifications, hazard rates, incident records, a 90-day inspection cadence, bin-entry confined-space gates, and `get_safety_status` (`lat.md/environmental-systems.md#Worker safety`).

Missing, and confirmed as good ideas by the user:

1. **Employment-law compliance** — minimum wage, overtime, child labour, and seasonal guest-worker (H-2A-style) programs as real obligations with deadlines and penalties.
2. **Practical safety equipment and exposure** — PPE purchasing/use, heat-stress exposure, and ergonomic injury — framed strictly as *farm-work safety*, not the farmer's life.

## Proposal

### 1. Labour-law compliance as filings/obligations

Reuse the compliance framework rather than building a new one:

- Extend `COMPLIANCE_FILING_REQUIREMENTS` / `evaluateComplianceFiling`, `sweepComplianceFilings`, `compliancePenaltyCents`, `FILING_AUDIT_DAY`, `filingPenaltyCents` (`lat.md/compliance-trade.md#Compliance filings`, `src/farmbench/engine/compliance-system.ts`, `src/farmbench/engine/compliance.ts`) with farm-employment obligations:
  - **Minimum wage:** a per-worker wage floor in the labour catalog; paying below it posts a penalty and back-pay via the payroll path (`settleWorkerPay`, `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyNight`, `lat.md/finance-night.md#Insurance and payroll`).
  - **Overtime:** hours above a weekly threshold trigger a premium, tracked through `updateWorkerDay`/`settleWorkerPay` and `set_worker_schedule`.
  - **Child labour:** an age/role restriction for workers under a threshold; assigning prohibited work is rejected at dispatch or penalised at inspection.
  - **Seasonal guest workers (H-2A-style):** a program with an application lead time, a certified wage rate, a housing/transport obligation, and a fixed seasonal window. Hiring through it is cheaper/more available in peak season but administratively bounded; misuse is a violation.
- New tools: `file_labour_compliance`, `get_labour_compliance_status`. Reuse `recordViolation` for breaches and the existing `Violation` record.
- Keep it a *cost and constraint*, never a score bonus — compliance is table stakes, not a strategy.

### 2. PPE and exposure safety

- Add PPE as input products in `input-market.ts` (`INPUT_STOCK_CAPS`, `supplierOrderFill`, `macroAdjustedUnitPriceCents`) with types (respirator, gloves, eye protection, hearing, hi-vis) and a `buy_ppe`/`issue_ppe` tool.
- `safetyHazardRate`, `evaluateWorkSafety`, `certifiedRateMultiplier`, `recordSafetyIncident` (`lat.md/environmental-systems.md#Worker safety`) gain a PPE modifier: unissued/incorrect PPE raises the hazard multiplier for the specific task (chemical handling, spraying, bin entry, chainsaw, grain handling).
- **Heat stress:** `labor.ts` already lists `'heat_stress'` as an injury type; wire weather heat (`weather.ts`, `floweringHeatFactor`-adjacent temperature logic, `thermalBandsForDay`) into a daily exposure risk for both workers and the owner (ties to `owner-work-capacity-and-injury.md`). Rest/water/shade interventions reduce it.
- **Ergonomic injury:** repetitive heavy work (manual harvest support, lifting, milking attachment from the automation doc) accumulates a fatigue/strain score in `updateWorkerDay`, raising sprain/strain probability.
- Safety inspections (`SAFETY_INSPECTION_INTERVAL_DAYS`, `safetyInspectionDue`, `safetyIncidentRate`) check PPE stock and issue records; `get_safety_status` reports PPE coverage, heat/ergonomic risk, and recent incidents — all observable.

## Accelerators already in the repo

- `lat.md/compliance-trade.md#Compliance filings`, `#Application label checks`, `#Chain audit and verification` — filing/penalty/verification patterns.
- `lat.md/machinery-labor.md#Hiring, morale, and comp`, `#Labor` — `WorkerState`, `updateWorkerDay`, `settleWorkerPay`, `workersCompClaimCents`, `hireMarketCandidate`.
- `lat.md/environmental-systems.md#Worker safety` — `SAFETY_CERTIFICATIONS`, `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, bin entry, `get_safety_status`.
- `lat.md/finance-night.md#Insurance and payroll` — `payrollPenaltyNight`.
- `src/farmbench/engine/labor.ts` (injury types), `weather.ts`, `compliance.ts`, `compliance-system.ts`, `safety.ts`.

## Neutrality, determinism, and tests

- **Neutral scoring:** compliance and PPE affect score only through wages, penalties, claims, injuries, and lost work. No "good citizen" bonus.
- **Determinism:** heat/ergonomic injuries and inspections draw from dedicated `RNG_STREAMS` entries addressed by seed/day/worker.
- **Invariants:** wage >= catalog floor for active workers, no prohibited child-labour assignment, PPE issue records reference real workers/stock, heat-risk within bounds, bounded compliance record caps.
- **Tests:** underpayment posts back-pay and penalty; overtime premium accrues; guest-worker window and lead time enforced; missing PPE raises incident probability; heat/ergonomic injuries reduce capacity; inspection detects violations; dual-basis NAV reconciles and exploit bots cannot profit from skipping compliance.
