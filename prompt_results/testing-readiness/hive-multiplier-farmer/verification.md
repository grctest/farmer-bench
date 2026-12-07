# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no bash/test runner used in this audit).

## What was verified

- Cited source files exist: `engine/apiary-gates.ts`, `engine/bees.ts`,
  `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, and the
  bee tool registries.
- Named symbols exist: `splitGate`, `SPLIT_MIN_HEALTH_PCT`,
  `SPLIT_RECOVERY_DAYS`, `allocateColonyId`, `withColonyHighWater`,
  `deriveSplitReady`, `assertStateInvariants`.
- Split handler calls `splitGate` (`registry-livestock-bees-actions.ts:1025`)
  and allocates/persists the high-water id (`:1097`, `:1194-1202`).
- Establish handler allocates/persists high-water
  (`registry-livestock-bees.ts:300`, `:343-346`).
- Invariant checks `apiaryColonyHighWater >= highestId`
  (`invariants-livestock.ts:407-419`).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- No runtime attempt of a double split; F1 is a source proof from the missing
  writer and inverted comparison.
- Exact number of splits possible in a phase was not enumerated.

## rg / grep queries used

- `splitGate|allocateColonyId|withColonyHighWater|deriveSplitReady|SPLIT_RECOVERY_DAYS|colonyHighWater|highWater`
- `lastSplitTick` (only declaration + read; no writer)
- `colony.id|ids.has|new Set|duplicate` in `invariants-livestock.ts`

## Evidence summary

All findings `source-verified`. No runtime or committed-artifact claims.
`lat.md/` was not modified; `lat check` is unavailable in this environment.
