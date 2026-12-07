# Stage 6 — Cross-collection check

Compare all twelve collections plus machine/operator ids for collisions after
re-buy.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Within-collection uniqueness | Yes for core | `invariants.ts:1253-1340` |
| Cross-collection uniqueness | **Not asserted** | `assertUnique` is called per collection, not across collections |
| Machine/operator binding uniqueness | Yes | `1337-1339` |
| Extended collections included | No | `assertUniqueIds` stops at core + leases + labour |
| Id prefixes separate most kinds | Mostly | `ID_PREFIXES` (`ids.ts:3-16`) |

## Per-stage trace

- **Tool/schema:** N/A.
- **Registration/availability:** N/A.
- **Handler:** N/A.
- **Engine mutation:** N/A.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** per-collection only.
- **Observation/alert:** N/A.
- **Ledger/NAV:** posting ids separate.
- **Source symbol:** `src/farmbench/engine/state/invariants.ts#assertUniqueIds`.
- **Evidence class:** source-verified.

## What works

Each core collection is collision-free internally, and the prefixed id scheme
(`F-`, `M-`, `H-`, `L-`, `B-`, `P-`, `WO-`, ...) keeps kinds distinct in practice.

## What is broken or missing

There is no cross-collection check (e.g. an inventory lot id equal to a notice
id would pass). Extended collections are not swept at all (F-ID-01).

## How to fix

See F-ID-01.
