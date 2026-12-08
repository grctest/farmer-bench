# Verification - stockperson

## Evidence setup

- Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
- Runtime **not re-probed** (no harness run authorized).

## Verified from source

- `WORKER_SPECIALTIES.stockperson` label and `minSkill 0.5`; specialty (not role) assignment.
- Specialty gates on health-sensitive care tasks, mutating herd-work sessions and herd-health
  diagnostics.
- `stockOperatorQualified` availability + specialty gate; routine-procedure skill floors.
- BCS history, FEC/drench, trim sessions, quarantine stamp, movement/sale gate, deadstock disposal
  clock and costs.
- Injury/quit/payroll/comp and performance/coaching/autonomy paths.
- Observation of specialty, duty status, standing duties, bedding and care ages.

## Not verified

- Any 365-day run, treatment-cost economics, or second-season persistence.
- Generated fallback schema parity for livestock/workforce tools (minified JSON table not
  inspectable without a shell) - unconfirmed, not found missing.
- Runtime success of any dispatcher path.

## Queries used

- `grep`: `stockperson|WORKER_SPECIALTIES|minSkill`, `bcs|bodyCondition|quarantine|deadstock|dispose`,
  `ppeStatus|PPE_REQUIRED|buy_ppe`, `stockOperatorQualified|ROUTINE_HUSBANDRY_SPECIALTY`,
  `performHusbandryProcedure|routineProcedure`.
- `glob`: engine and registry TypeScript lists, labour catalogue.
- `lat_search` returned no results, so `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/community-welfare.md` and `lat.md/machinery-labor.md` were read directly alongside
  source.

## Evidence-class summary

- source-verified: all matrix rows and all three findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified from current source (no runtime, no dispatcher probe, no lat CLI):

- SP-01: `quarantineHerd` still has no operator/specialty check (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1551-1593`); `dispose` still has no `SPECIALTY_FOR_CARE_TASK` entry (`src/farmbench/engine/care.ts:128-133`); non-invasive procedures still check skill only (`src/farmbench/engine/routine-husbandry.ts:236-243`) - **confirmed**.
- SP-02: `routineProcedureQualified` still accepts the safety certificate OR the stockperson specialty (`src/farmbench/engine/routine-husbandry.ts:164-180`) while `stockOperatorQualified` requires the specialty (`:144-162`) - **confirmed**.
- SP-03: core claim confirmed (`src/farmbench/tools/registry/animal-care.ts:669-796` reads no PPE), but two citations were stale: the PPE gates are at `src/farmbench/tools/registry-work-order-activation.ts:494-528` and `src/farmbench/engine/labor.ts:252-257`; `ppeStatus` is consumed at `src/farmbench/engine/labor-system.ts:229`, `src/farmbench/tools/registry/compliance.ts:940` and `src/farmbench/tools/registry/labor.ts:2066` - **corrected, severity unchanged**.

Also checked and found live: `WORKER_SPECIALTIES.stockperson` (`workforce.ts:31`), `SPECIALTY_TASK_REQUIREMENTS` (`task-assignments.ts:453`), `moraleBand`/`resignationRisk` (`crew-morale.ts:6,13`), performance tools (`worker-performance.ts:41,132,163,191`), `payrollPenaltyCents`/`workersCompPremiumCents` (`labour-management.ts:776,792`), `trainWorker` (`labour-management.ts:514`), and no stockperson wage band in the labour catalog.

Queries/reads used: `stockperson`, `SPECIALTY_FOR_CARE_TASK|careTaskBlocker`, `ppeStatus`, `PPE_REQUIRED`, `rollInjury`, `payrollPenaltyCents|workersCompPremiumCents`, `trainWorker`, `WorkerRole`; direct reads of the cited handlers and `routine-husbandry.ts`.

Evidence-class summary (enhancement pass): source-verified 3; corrected 1 (SP-03 citations); invalidated 0; new 0; committed-artifact 0; runtime-probed 0; historical 0. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if probed).
