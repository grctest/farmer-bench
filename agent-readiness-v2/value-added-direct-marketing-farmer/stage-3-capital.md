# Stage 3 — Capital

Intent: post-harvest and processing lines are capital structures counted in NAV, with bounded daily throughput ([crop-operations](../../lat.md/crop-operations.md) — Specialty post-harvest and protected cultivation / Value-added processing; [finance](../../lat.md/finance.md) — Ledger / Credit and debt; [scoring](../../lat.md/scoring.md) — NAV and outcomes).

## What works now (verified, seed 1)

Both builders are registered, priced, and mutate real state:

- `build_postharvest_line {lineKind:'wash_pack'}` → `buildPostharvestLine` posts a balanced `equipment`/`cash` entry, appends a `StructureState` with `capacityKgPerDay`, and records the line on `extendedSystems.postharvest.lines` (`src/farmbench/engine/postharvest.ts:107-173`; tool at `src/farmbench/tools/registry/crop-animal-expansion.ts:47-76`). Probe: `OK {lineId:'POST-0-1', costCents:1,200,000}`.
- `build_processing_line {kind:'butter'|'cheese'}` → `buildProcessingLine` posts capital, appends a NAV-bearing structure, and records `extendedSystems.valueAdded.lines` (`src/farmbench/engine/value-added-processing.ts:187-255`; tool at `src/farmbench/tools/registry/value-added-processing.ts:17-38`). Probes: `OK {id:'VAL-butter-0-2-1', costCents:4,500,000}` and `OK {id:'VAL-cheese-0-1-1', costCents:9,000,000}`.
- Capital/record caps and id generation work: `INSUFFICIENT_FUNDS` fired correctly when a `cheese` line (`9,000,000c`) was attempted with `8,800,000c` cash after a wash/pack purchase.
- **Daily capacity is now honestly tracked and shared across batches (v1 F-11 partly FIXED).** `ValueAddedState` carries `processedDayKey` and `processedTodayKgByLine` (`value-added-processing.ts:156-164`); `processValueAddedBatch` computes `processedKg` for the current day and rejects when `processedKg + source.quantity > profile.capacityKgPerDay` (`:275-292`), then records the increment (`:378-384`). Probe: after one 99.79 kg batch, state showed `processedDayKey:'0-1'`, `processedTodayKgByLine:{'VAL-cheese-0-1-1':99.79}`. Post-harvest already tracks `processedKg[dayKey][lineId]` (`postharvest.ts:196-206,260-264`).

## What is broken or missing now

### Line capital is immediately written down ~50% in holding NAV (v1 F-08, STILL OPEN)

`buildProcessingLine` sets `resaleValueCents: Math.round(profile.capitalCents / 2)` (`value-added-processing.ts:225`) and `buildPostharvestLine` sets `Math.round(profile.capitalCents * 0.5)` (`postharvest.ts:164`). Holding-basis NAV sums structures at `resaleValueCents` (`src/farmbench/engine/scoring.ts:115-116`; forced basis `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` at `:252`). Probe:

| Action | Cash spent | Holding-NAV change | Note |
|---|---|---|---|
| `wash_pack` line | 1,200,000c | `27,486,000 → 26,886,000` = **−600,000c** | structure booked at 600,000c |
| `cheese` line (separate run) | 9,000,000c | structure booked at 4,500,000c | same 50% rule |

The line must generate enough cash margin merely to climb back to its starting NAV, before household draw, rent, and obligations. No `capitalInvested` NAV component or depreciation-driven mark exists for these structures.

### Whole-lot requirement remains (residual of F-11)

`processValueAddedBatch` rejects any lot larger than `capacityKgPerDay` outright (`value-added-processing.ts:280-292`) rather than processing a capped slice. Post-harvest correctly uses `Math.min(lot.quantity, remaining)` (`postharvest.ts:201-205`). An agent holding an over-capacity raw lot gets `CAPACITY_EXCEEDED` with `remainingKg` but no way to split the lot except manual re-booking.

### No horizon/payback guidance

Neither build tool description states that the scored horizon is one 365-day year or that a line must be run near daily capacity to pay back (stage 7 quantifies this). The tools `OK` happily accept capital that cannot be recovered by a lightly used line.

## Exact fixes

1. Book processing/post-harvest structures at `capitalCents` on install (or add a first-year `capitalInvested` NAV component) and let `structuresWearNight`/depreciation drive the mark down; align `resaleValueCents` in `value-added-processing.ts:225` and `postharvest.ts:164`. Re-check `FORCED_LIQUIDATION_HAIRCUTS.structures` (`scoring.ts:252`) so holding and forced bases stay ordered.
2. In `processValueAddedBatch` (`value-added-processing.ts:275-292`), process `Math.min(source.quantity, capacity - processedKg)`, consume only that slice via `consumeInventoryQuantity`, and scale labour/energy/output accordingly — mirroring `postharvest.ts:201-205`.
3. Add a horizon/payback line to both build-tool descriptions naming the 365-day scoring horizon and the approximate batches needed to recover capital.

See [findings-and-fixes.md](findings-and-fixes.md) F-08, F-11, N-3.
