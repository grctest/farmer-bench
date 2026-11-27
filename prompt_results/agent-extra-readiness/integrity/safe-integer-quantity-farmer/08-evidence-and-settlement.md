# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show the invariant holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## Evidence

- **Runtime-probed:** seed-1 postings produced only safe-integer cash/ledger values; unit conversion helpers return fractional kg (`907.18474` per short ton, `45.359237` per cwt) but the storage path rounds them; direct hub rejected a fractional lot; a fractional-lot state committed through a tool succeeded until Night.
- **Source-verified:** `postharvest.processedKg` remains the one quantity field validated only for finiteness (`invariants-extra.ts:134-140`), so fractional kg can be stored there. `workOrders.acres` is intentionally exempt from safe-integer checks (`invariants.ts:1330,1345`).

## Verdict

**PARTIAL.** Findings F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
