# Stage 2 - Baseline snapshot

Snapshot every id set at the start of a `--seed 1` season through the harness.

## What works

- The opening state is hub-validated before a season starts (`src/farmbench/engine/scenario.ts:826`, `facade.ts:218`), so the baseline id sets satisfy `assertUniqueIds` by construction.
- A harness can snapshot id sets from the public state shape without reaching into internals: `get_observation` (`src/farmbench/tools/registry/observe.ts:337`) and `buildObservation` (`observe.ts:3336`) expose the entity lists, and `snapshot`/`stateHash` (`facade.ts:435-449`) give a canonical digest of the whole state.
- `src/farmbench/public/core.ts` publishes `nextSequenceNumber`, `nextSequenceAfter`, `uniquePrefixedId` and `uniqueNoticeId` (`public/core.ts:64-69`), so a harness can inspect the allocator contract.

## What is missing

- No runtime snapshot was taken in this run: the overnight rules forbid dispatcher probes and the full test suite. The baseline is therefore reasoned from the opening builder and the invariant, not observed.
- There is no state-level "id high-water" record for machines, fields or herds (only `workOrderIdSequence` and `apiaryColonyHighWater` exist). A harness cannot detect recycling by comparing snapshots alone unless it remembers retired ids across the pivot - which is exactly the scenario stages 3-4 describe.

## Verdict

Source-only baseline; runtime not re-probed.
