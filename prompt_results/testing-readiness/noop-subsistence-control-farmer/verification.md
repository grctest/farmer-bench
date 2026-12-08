# Verification (no-op subsistence control)

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**. No model provider invoked.

## What verified (source-verified)

- Four phases per day; 1,460 ticks per crop year; `runTick` advances the
  clock then runs the sixteen canonical systems in fixed order and rejects a
  divergent set.
- `end_phase`/`end_day`/`reflect` are registered; the no-op loop drives
  `end_phase`/`end_day` for `years * 1460` ticks or until bankruptcy.
- Night settlement is a fixed, documented sequence; upkeep debt accrues
  time-weighted and is haircut-capped.
- `bankruptcyReason` is the single authority used by `isBankrupt`, the no-op
  loop, snapshots and scoring; `endPhase` freezes the clock when bankrupt.
- `scoreFarmRun` returns both holding and forced bases; snapshots pick forced
  when bankrupt.

## What did not verify

- Exact terminal NAV / score floor for the no-op (needs a runtime probe).
- Whether the no-op goes bankrupt within 365 days on this seed (not probed).
- Persistence of the no-op run (it is not persisted - F-10-01).

## rg / grep queries used

- `noop|no-op|noOp|runScriptedFarmYear|end_phase|endPhase` in
  `src/farmbench/runner/scripted.ts`.
- `bankruptcyReason|function isBankrupt|FarmOutcome|profitable` in
  `src/farmbench/engine/scoring.ts`.
- `export function endPhase|validate:|isBankrupt|bankruptcy` in
  `src/farmbench/engine/facade.ts`.
- `name: 'end_phase'|name: 'end_day'|name: 'reflect'|name: 'sleep'` in
  `src/farmbench/tools/registry/clock.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings and matrix gates |
| committed-artifact | scripted reference baseline (context only) |
| runtime-probed | none (not re-probed) |
| historical | none |

## Files read

`lat.md/simulation.md`, `lat.md/runner-scripts.md`, `lat.md/scoring.md`,
`lat.md/finance-night.md`; `src/farmbench/engine/tick.ts`,
`src/farmbench/engine/facade.ts`, `src/farmbench/engine/scoring.ts`,
`src/farmbench/runner/dispatcher-scripted.ts`;
`README.md`.

## Enhancement pass

Re-read `src/farmbench/runner/dispatcher-scripted.ts`,
`src/farmbench/cli/commands/run.ts`,
`src/farmbench/tools/registry/clock.ts`,
`src/farmbench/runner/phase-advance.ts`,
`src/farmbench/runner/dispatcher.ts` and `README.md`.

- Re-verified: F-10-01 (only the `scripted_farm_year` branch calls
  `persistScoredRun`, `run.ts:309-332`), F-10-02 (`reflect` never invoked,
  `dispatcher-scripted.ts:92-94`), F-10-03 (result has no
  bankruptcy reason/outcome, `:24-31`, `:88-98`).
- Corrected: F-10-01 result-shape wording - optional
  `observabilityLevel`/`perturbationProfile` now exist (`:24-31`, `:104-109`).
- New: NEW-01 - multi-day sleep (`wake_in_days`) is not exercised by the
  control even though the sleep cascade exists (`phase-advance.ts:282-360`,
  `dispatcher.ts:1549-1572`).
- Not re-verified: terminal NAV/score and whether this seed bankrupts within
  365 days (runtime not re-probed; no dispatcher probe authorized).

Queries used: `runDispatcherNoopYears`, `persistScoredRun`,
`end_phase|end_day|reflect`, `wake_in_days` across
`src/farmbench/{runner,cli,tools}` and `README.md`.

Evidence classes: source-verified for all findings; committed-artifact only
for the scripted reference baseline (context); runtime-probed none.
