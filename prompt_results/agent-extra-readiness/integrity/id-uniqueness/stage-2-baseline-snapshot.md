# Stage 2 — Baseline snapshot

At the start of a `--seed 1` season, snapshot every id set through the harness.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Opening state is invariant-validated | Yes | `facade.ts:218` (`createRun`), `scenario.ts:826` |
| Canonical snapshot is deterministic | Yes | `core/canonical.ts#canonicalStringify`; `state-model.md#Canonical envelopes` |
| Id sets can be enumerated from state | Yes | the collections in `assertUniqueIds` |
| Runtime snapshot of a seed-1 season | **Not performed** | no probe authorized |

## Per-stage trace

- **Tool/schema:** N/A (harness).
- **Registration/availability:** opening scenarios resolve via
  `loadOpeningScenario` (`state-model.md#Opening scenarios`).
- **Handler:** `buildStartingState`.
- **Engine mutation:** none at day 0 beyond opening construction.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertStateInvariants` after build.
- **Observation/alert:** N/A.
- **Ledger/NAV:** opening ledger is never perturbed by scenario variants
  (`state-model.md#Opening scenarios`).
- **Source symbol:** `src/farmbench/engine/scenario.ts#buildStartingState`.
- **Evidence class:** source-verified; runtime not re-probed.

## What works

The opening state is validated before the season, so the baseline id sets are
internally unique by construction.

## What is broken or missing

No runtime baseline was captured in this environment.

## How to fix

Run the authorized harness with seed 42 (or `--seed 1`) and snapshot
`state.land.parcels`, `machinery.machines`, `structures`, `inventory`,
`livestock`, `apiary`, `events`, `obligations`, `notices`, `scheduled`,
`workOrders`, `fields`, plus bound machine/operator ids.
