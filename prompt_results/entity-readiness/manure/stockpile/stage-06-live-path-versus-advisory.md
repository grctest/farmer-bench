# Stage 6 - Live path versus advisory

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is the Night path live, and does the stockpile's band come from state (the cheapest kind)?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Night path | `advanceManureStorageNight` called from `src/farmbench/engine/finance-system.ts:198` inside `runTick`'s canonical finance Night (`src/farmbench/engine/tick.ts:33-50`). |
| Cheapest band | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` and `MANURE_STORAGE_KINDS.stockpile.overflowFineCents = 8_000`, the smallest of the three (`manure-storage.ts:89-93`, `:317-323`); the Night fine reads the kind table (`:595`). |
| Guardrail helpers | `manureStorageSafe`, `manureReconciliation`, `daysToFull`, `mmpCadenceView` all have live callers (pit stage 6 lists sites). |
| Prompt claim | "no production callers" for `manureStorageSafe`/`manureReconciliation` is contradicted by current source. |
| Exact symbols | `advanceManureStorageNight`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `MANURE_STORAGE_KINDS`. |

## Trace

1. Night: fill, fine, cure, reconcile inside the tick.
2. Reads: status/observation use the same helpers.
3. Capacity cost and fine are looked up from the tables, not literals.

## What holds

- Live canonical path; cheapest band is table-derived.

## Gaps

None.
