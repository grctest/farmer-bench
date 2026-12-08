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

## Enhancement pass

Re-verified by direct reads of current source:

- `src/farmbench/engine/apiary-gates.ts` (whole file) - `SPLIT_RECOVERY_DAYS`
  (22), `splitGate` (87-124, recovery read 113-115, season check 116-122),
  `splitRecoveryUntilTick` (126-131, no caller), `allocateColonyId` (48-59),
  `withColonyHighWater` (62-73).
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1000-1210` -
  gate call at 1025, daughter allocation at 1097, parent update 1145-1156 with
  no `lastSplitTick`, high-water persist 1194-1202.
- `src/farmbench/tools/livestock/registry-livestock-bees.ts:280-352` -
  establish allocation 300, high-water persist 343-346.
- `src/farmbench/engine/state/invariants-livestock.ts:330-549` -
  high-water check 407-419 is conditional on the mark; contract colony-id Set
  at 526.
- `src/farmbench/engine/bees.ts:315-357,925-968` - `deriveSplitReady` 336-344
  (no health check, no caller); observation readiness uses `splitGate` at 956.
- `src/farmbench/engine/observe-views.ts:2794-2800` - `splitReady`/
  `splitBlockers` from `splitGate`.
- `lat.md/livestock.md:37-57` - design intent for split gates and recovery.

Grep queries used: `lastSplitTick`, `splitRecoveryUntilTick`, `splitGate`,
`deriveSplitReady`, `apiaryColonyHighWater`. The environment's grep is
intermittently flaky, so each negative result was cross-checked with a direct
read of the owning file.

What could not be verified: a real double split and its rejection (needs the
harness); runtime not re-probed. Evidence classes: source-verified for all
dispositions; runtime-probed 0; committed-artifact 0; historical 0.
Dispositions: confirmed 3 / corrected 0 / invalidated 0 / new 1.
