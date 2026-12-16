# Stage 5 — Shrink and fees

**Question:** trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the
settlement ticket and net cash.

## What the source shows

- `src/farmbench/engine/elevator.ts#elevatorScaleShrink(quantityBu, moisture,
  gate, shrinkPctPerPoint)` returns `grossQuantityBu`, `paidQuantityBu`,
  `shrinkQuantityBu` and `shrinkPct`; it throws if shrink reaches 100%.
- `#elevatorDryingFeeCents(quantityBu, moisture, gate, centsPerBuPerPoint)`
  charges per point above the gate, or the provisional flat fee when no rate is
  given, and throws on unsafe cents.
- `tools/registry/logistics.ts` `settle_elevator` derives the handling profile
  from the grain-handling catalog, computes the drying gate, credits any
  already-paid drying fee (`dryingFeePaidCents` on the lot), computes
  `rawDryingFeeCents` at 8 cents/bu/point, and builds shrink from the catalog
  range midpoint.
- Both values are passed into `buildSettlementTicket`
  (`shrinkQuantityBu`, `dryingFeeCents`) and the net is posted to cash.

## Verdict

**Works.** Shrink reduces paid bushels and drying reduces net cents on the live settlement path. No gap.

## Evidence

Source-verified: `engine/elevator.ts#elevatorScaleShrink`,
`#elevatorDryingFeeCents`; `tools/registry/logistics.ts` (`settle_elevator`).
