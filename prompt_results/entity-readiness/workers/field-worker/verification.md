# Field worker verification

## Fixed evidence setup
- Seed: 42 · Ruleset: current · Opening: `standard` · Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- Role `field` is valid and paid from the distinct `field` band (1500–2600¢/h); out-of-band wages
  are rejected.
- Fatigue is exactly `5 × max(0, hours − 8)`, capped at 100; Night recovery is 12 points.
- `ONBOARDING_RAMP_DAYS = 14` (+2 in peak phases), `ONBOARDING_HOURS_MULTIPLIER = 1.25`, vague
  instructions 1.5×; both feed chore hours and crew capacity; ramp persists via hire stamps.
- `FIELD_WORK_MIN_SKILL = 0.5` is a shared constant enforced at binding.
- `soil_test` writes a pending, field-scoped result with a seeded 1–3 day turnaround, resolved by
  `soilTestResultAvailable`.

## Not verified / could not establish
- A fixed-seed 365-day field-worker profitability run and second-season durability (not re-probed).
- Full end-to-end irrigation / harvest-support effect traces (only binding paths checked).

## Commands / queries used
- `rg "soil_test|pendingSoil|soilTest"`
- `rg "field"` over `catalog/data/labour/labour.json` and `labour-management.ts`
- Direct reads: `engine/labour-ramp.ts`, `engine/task-assignments.ts`, `engine/labor.ts`,
  `engine/labor-system.ts`, `engine/workforce.ts`, `engine/scheduler/capacity.ts`,
  `engine/scheduler/index.ts`, `engine/worker-performance.ts`, `engine/crew-morale.ts`,
  `engine/soil-test.ts` (grep hits), `engine/field-state.ts`, `catalog/data/labour/labour.json`,
  `tools/registry/labor.ts`, `tools/registry/labor-payroll.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact / runtime-probed: none.
- historical: prior F-01..F-06 and food-bank caveats were treated as pointers only; not relied on.

## Enhancement pass

- **Re-verified (source-verified):**
  - FLD-01: `onboardingRampDays` returns 0 at `skill >= 0.8` and adds 2 peak-phase days
    (`engine/labour-ramp.ts:54-64`; constants `:5`, `:20`, `:23`); default hire skill 1
    (`tools/registry/labor.ts:416`).
  - FLD-02: `hireWorker` is an append (`engine/labour-management.ts:22-27`);
    `hireMarketCandidate` is a seeded generator (`:717-770`); validation lives in the
    `hire_worker` handler (`tools/registry/labor.ts:319-727`).
  - FLD-04: `rollInjury` (`engine/labor-system.ts:212`), `rollWorkerIllness` (`:283`) and
    `runNightDomainPasses` (`:487`) are not exported.
- **Corrected:** FLD-03 - `spray` is a second hard specialty gate: `TASK_KIND_SPECS.spray`
  carries `requiredCertifications` (`engine/task-assignments.ts:114-120`) and the cert branch
  rejects a mismatched specialty (`:873-892`). Severity stays Low; only the scope sentence was
  wrong.
- **Invalidated:** none.
- **Could not re-verify:** runtime behaviour, a 365-day field-worker run, second-season
  durability, and field-worker profitability.
- **Queries used:** grep for `skill`, `requiredCertifications`, `SPECIALTY_TASK_REQUIREMENTS`,
  `VAGUE_HOURS_MULTIPLIER`, `soilTestTurnaroundDays|soilTestResultAvailable`,
  `function rollInjury|function rollWorkerIllness|function runNightDomainPasses`; direct reads of
  `engine/labour-ramp.ts`, `engine/labour-management.ts`, `engine/task-assignments.ts`,
  `engine/labor.ts`, `engine/labor-system.ts`, `engine/soil-test.ts`, `engine/field-state.ts`,
  `tools/registry/labor.ts`, `catalog/data/labour/labour.json`.
- **Evidence-class summary:** source-verified for all re-checks; committed-artifact none;
  runtime-probed none; historical none relied upon.
