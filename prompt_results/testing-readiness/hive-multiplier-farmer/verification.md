# Verification - hive-multiplier farmer

## What was verified

- `splitGate` and its constants, and that the live `manage_bees split` handler calls it before any state change, with additional mite-treatment, cap and inventory gates.
- That `lastSplitTick` has no writer and `splitRecoveryUntilTick` has no caller, making the recovery branch unreachable.
- `allocateColonyId` monotonicity over live ids and the persisted mark, both writers persisting it, and the invariant that rejects a mark behind a live id.
- That establish and split are the only colony-creating writers.
- `effectiveHives` weighting (health and placement, no queenright filter) and its use in `pollinationFactor`.
- The absence of `deriveSplitReady` and the current owner of the concept.

## What was not verified

- No tests, no check chain, no dispatcher probe, no live provider. All claims are `source-verified`.
- The apiary catalog's `requeening_recovery_days`, `max_colonies` and starting colony values were not read from catalog data; the report refers to them by symbol.
- Queenless population decay rates were located but not numerically traced over a season.

## Queries used

- `grep deriveSplitReady|allocateColonyId|withColonyHighWater|splitRecoveryUntilTick`
- `grep lastSplitTick`
- `grep 'apiary: [...'|apiary.push|apiary.concat`
- `grep highWater|colony|apiary` in `state/invariants-livestock.ts`
- `grep export function effectiveHives|export function pollinationFactor|export function updateColony|queenless|queenStatus` in `bees.ts`
- Reads: `apiary-gates.ts` (full), `registry-livestock-bees-actions.ts` (1020-1239), `registry-livestock-bees.ts` (280-369), `bees.ts` (405-474, 660-839, 1360-1449), `invariants-livestock.ts` (apiary section).
- Design docs: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/state-model.md`, root `README.md`.

## Evidence summary

| Evidence class | Material claims |
| --- | --- |
| source-verified | all stage claims with file:line |
| committed-artifact | none |
| runtime-probed | 0 (not authorized) |
| historical | none |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
