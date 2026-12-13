# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year with a sell/re-buy pivot show no collisions, or are recycled ids recorded at settlement?

## Source-level evidence (runtime not re-probed)

- No id recycling can be **silent** for a checked list: `assertUniqueIds` runs at every hub invocation, and the dispatcher discards a rejected candidate (`dispatcher.ts:1538-1554`). A recycled id that caused a true duplicate in a checked list would fail the tool call, not settle.
- Recycling that aliases a stale reference is silent by design: the id is unique where it is checked, and the stale reference is in an unchecked list (`I-01`, `I-02`).
- Persisted runs are protected against id tampering by the canonical hash on snapshot read (`snapshot-storage.ts:328-350`) plus the hub.
- The equipment-purchase sequence is persisted on `programsState.funds`, so loan-id collisions do not occur even though machine ids do (`machinery.ts:222-244,246`).

## What is missing for a fully evidenced claim

- A real `--seed 1` season with a sell/re-buy pivot was not run (overnight rules). The decisive probe would snapshot every id set, sell the highest machine/field/herd, re-buy, and re-snapshot: expected observation is a recycled id with a stale reference (e.g. a terminal work order or `tankMachineId` pointing at the new entity), and `assertStateInvariants` passing because no list holds a duplicate.
- A duplicate-id failure message at the tool result is expected for `I-03`; no test pins it.

## Verdict

Uniqueness within checked collections is source-verified and enforced; cross-pivot aliasing is source-verified as unguarded. Runtime not re-probed (environment restriction, not a source finding).
