# Stage 6 — Programs and filings

Intended behavior: an agent applies for cost-share and disaster programs and ARC/PLC elections; the engine enforces deadlines, documents, stacking conflicts, preapproval, conservation compliance and disaster prerequisites; FSA pays against planted history on day 215; and every rejection is an actionable, agent-visible code. Documented in `lat.md/information-programs.md#Programs`, `lat.md/finance-night.md#Transfers and compliance`, and `lat.md/error-model.md#Tool result codes`.

## What works now

Most v1/v2 program findings are FIXED:

- `apply_grant` (`src/farmbench/tools/registry/programs.ts:194`) now imports and uses `FSA_ENROLMENT_DEADLINE_DAY` (day 30) and `FSA_ACREAGE_REPORT_DEADLINE_DAY` (day 137) from `src/farmbench/engine/programs.ts` (`:106-108`); the local `ARC_PLC_DEADLINE_DAY = 306` duplicate is gone. CE-10 fixed.
- `fsaEligibility` (`programs.ts:154`) is called at `programs.ts:561`, with election day, acreage-report day, base acres, AGI proxy and conservation compliance. Ineligibility returns `PROGRAM_CONFLICT` or `CONSERVATION_NONCOMPLIANCE` with the failing `reasons`.
- Stacking is enforced: `normalizeProgramId` (`:46`), `programStackingConflict` (`:70`, now understands `arc_plc:ARC|PLC:<crop>`), and `programStackingAllowed` (`:91`) are called in `apply_grant` at `:213`, `:345`, `:382`, and `:587`. Seed-1 probe: electing PLC then ARC for corn returned `PROGRAM_CONFLICT` with `status: 'rejected'`. CE-3 fixed.
- Cost-share now routes through `evaluateExtendedProgram` (`programs.ts:353`): `COST_SHARE_DEFINITIONS` (`:88`) has EQIP `requiresApprovalBeforePractice: true, conflictsWith: ['crp']` and CSP `conflictsWith: ['crp']`. Seed-1 probes: EQIP with `practiceStarted: true, approved: false` returned `PRACTICE_BEFORE_APPROVAL`; EQIP with no conflict paid 45,000c and CSP paid 24,000c. CE-5 fixed.
- Recoverable codes map to `rejected`: `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` (`:416`) now includes `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CONSERVATION_NONCOMPLIANCE`, `DEADLINE_PASSED`, `FUNDS_EXHAUSTED`, `INVALID_APPLICATION`, plus `RATES_PENDING`; `toolStatusForCode` (`src/farmbench/tools/registry-types.ts:285`) consults `isDomainRejectionCode` (`:296`). Seed-1 probe: `bee_disaster` without documents returned `MISSING_DOCUMENT` with `status: 'rejected'`. CE-7 fixed.
- Cost-share math is disclosed: `apply_grant` result includes `costSharePct`, `rateCentsPerAcre`, `eligibleCostCents`, `advertisedPaymentCents` (90,000c vs paid 45,000c), `paymentBasis`, and `reimbursementLagDays` (`:479-495`). CE-13 fixed (the half-rate is by design, now transparent).
- Provisional zero-rate programs are warned: `get_profit_levers` (`src/farmbench/engine/profit-opportunities.ts:101-106`) says "rates provisional; some may pay $0"; the `apply_grant` description (`:199`) says the same; zero-rate approval returns `RATES_PENDING` with `paymentPendingRates: true` (`:268-289`). CE-14 fixed.
- `cancel_ecosystem_enrollment` is registered in the same tool group (`:662`) and works (stage 5).
- FSA harvest void is fixed: `fsaPlantedAcresForCrop` (`programs.ts:714`) prefers standing crop, then this year's `fieldHistory`, then `base_acres`; `postFsaArcPlc` (`:945`) uses it for the day-215 `acreageSpotCheck` (`:1067`). Seed-1 probe at day 215: no `FSA_SPOT_CHECK_FAILED` notice; spot check passed with `source: 'base_acres'`. CE-2 fixed.

## What is broken or missing now

- NEW-15 (Medium): the base-acre fallback is **not planted evidence**. `fsaPlantedAcresForCrop` (`:714-741`) returns `{ acres: baseAcres, source: 'base_acres' }` when nothing is standing and no field history exists, and `postFsaArcPlc` treats that as a passed spot check (`:969-975`). A farm that never planted can pass the acreage spot check; if the effective price were below the PLC reference, it would collect a payment on unplanted acres. In this seed-1 run the spot price was 400c vs a 370c reference, so `plcPaymentCents` (`:198`) returned 0 and no cash moved — the gameability is latent, not realized.
- CE-9 (PARTIAL): the day-30 election deadline is visible in `get_upcoming_obligations`, but the acreage-report day (137) and payment day (215) are still absent from `namedDeadlines` (`src/farmbench/engine/observe.ts:1608`).
- Disaster programs `livestock_indemnity` and `bee_disaster` still have `rateCentsPerAcre: 0` (`programs.ts:37`, `:76`) and pay nothing; this is now disclosed rather than hidden, so it is not a silent failure.
- `record_arc_benchmark` (`src/farmbench/tools/registry/finance-filings.ts:200`) is the filing tool for ARC benchmark history; `postFsaArcPlc` reads the benchmark from `programsState.funds['fsa_arc_benchmark_<crop>']` (`:1008-1010`), so an ARC election without that record pays 0 — correct, but the agent must discover the prerequisite.

## Exact fixes

1. In `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:969-975`), require planted evidence for the spot check: accept `source: 'standing' | 'field_history'` only, and use `base_acres` solely to size the payment. If neither standing nor history exists for the year, emit `FSA_SPOT_CHECK_FAILED` with code `NO_PLANTED_EVIDENCE` (extend `AcreageSpotCheckCode`, `:588`) instead of passing.
2. In `src/farmbench/engine/observe.ts#namedDeadlines` (`:1608`), add per-crop `fsa_acreage_report` (day 137) and `fsa_payment` (day 215) deadlines for each `arc_plc:*` election, with `enablingTool: 'apply_grant'` / `'file_acreage_report'`.
3. In `apply_grant`'s ARC/PLC branch (`programs.ts:645-655`), include `paymentPrerequisite: 'record_arc_benchmark'` when `election === 'ARC'` and no `fsa_arc_benchmark_<crop>` fund exists, so the agent knows why a future payment would be zero.
