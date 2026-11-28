# Stage 4 — Re-buy pivot

## Contract

Re-buy must not reuse an array-length-derived id after a shrink.

## Implementation and live-caller chain

Several allocators still derive ids from `array.length + 1`: worker `W-${existing.length + 1}` (`tools/registry/labor.ts:594`), work order `WO-${state.workOrders.length + 1}` (`tools/registry-work-orders.ts:824`, `engine/agronomy.ts:811`, `tools/registry/scheduler.ts:773,877`, `tools/registry/machinery.ts:3003`), ledger posting `POST-${postings.length + 1}` (`engine/ledger.ts:191`).

## Evidence

- **source-verified:** full list of `length + 1` id sites in `src/`.

## Verdict

**Broken — [I1](findings-and-fixes.md):** removing an entity can cause the next mint to reuse its id.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
