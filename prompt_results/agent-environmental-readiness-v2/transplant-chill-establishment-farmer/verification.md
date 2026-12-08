# Verification — transplant-chill establishment farmer

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**.

## What was verified

- `TRANSPLANT_CROPS` is a published table: `src/farmbench/engine/transplants.ts:18`.
- `transplantWeatherFactor` reads seeded weather: `transplants.ts:342-351`.
- `useTransplantBatch` is called by a live tool:
  `src/farmbench/tools/registry/crop-animal-expansion.ts:969`.
- One-shot consumption: `transplants.ts:420-426`.
- Bonus/health reach population: `crop-completion.ts:922-934`,
  `crop-zone-commit.ts:275-288`.
- Population reaches yield: `yield.ts:12-23`, `crop-zones.ts:483-501`.
- Factor is regime-blind: `transplants.ts:347` omits the regime argument.

## What was not verified

- Economic cold-vs-warm difference (no runtime).
- Whether nursery night-temperature telemetry exists elsewhere (not in the
  batch readout traced here).

## Queries run

- `transplantWeatherFactor|useTransplantBatch|TRANSPLANT_CROPS`
- `transplantBonusPct|transplantHealthPct`
- `population|yieldPotential` in `src/farmbench/engine/yield.ts`
- `population` in `src/farmbench/engine/crop-completion.ts`

## Evidence summary

Hand-off and stage-consequence are fully functional. Weather-factor and
orientation are partial. Profit is not verifiable economically.

## Enhancement pass

Re-read the prompt (`prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`)
and re-derived each finding from current source with read/grep only (runtime not re-probed:
seed 42, current ruleset, "standard diversified farm", 365 days).

Re-verified (source-verified):

- FB-TC-01: bands `0.9/0.95/1` and `weatherForRunDay` without `climate` at
  `transplants.ts:342-351`; factor applied at hand-off `:389-395` and persisted at `:400-413`.
  Also confirmed that omitting `climate` still re-derives the year's regime kind
  (`weather.ts:1953-1961`), so the real loss is persisted severity/whiplash/multi-year state
  (`weather.ts:1130-1186`, `:1871-1925`) - the fix was improved accordingly.
- FB-TC-02: batch readout `tools/registry/greenhouse.ts:254-266` has no `weatherFactor`/`tMinC`.
- FB-TC-03: no paired cold-vs-warm comparison; only single-day unit calls at
  `tests/unit/v6-domain-night.test.ts:294` and `tests/harvest-context.test.ts:257`.
- Hand-off chain: `crop-animal-expansion.ts:969` calls `useTransplantBatch`; markers reach
  population at `crop-completion.ts:922-934` and `crop-zone-commit.ts:275-288`; bound at
  `invariants-foundation.ts:97-98`.

Could not be verified: the economic cold-vs-warm delta (needs a run).

Queries used: `transplantWeatherFactor`; `useTransplantBatch`; `transplantBonusPct|
transplantHealthPct`; `restoreTransplantBatchAfterAbandonedPlanting`; `upper_c`/`baseTempC` in
the catalog and `crop-zones.ts`.

Evidence-class summary: all enhancement claims are source-verified; economics stays
not re-probed.
