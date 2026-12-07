# Stage 5 - Herd accounts

Trace grazed feed and manure into the herd reserve and the living herd tick.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `graze_cover_crop` writes herd fields; `get_herd_status` reads reserves and cover days. |
| Reachable | Pass | Requires a herd; handler resolves the herd id from state. |
| Executed | Pass | Direct mutation of `feedReserveKg`, `feedReserveValueCents`, `manureKg`. |
| Effective | Partial | Values are consumed by the herd tick, but the graze credit magnitude is wrong (IC-60-1). |
| Observable/recoverable | Pass | Herd status exposes reserve kg/value, cover days and quality alerts. |
| Settled/durable | Pass | Values persist on `HerdState`; feed consumed is posted through the feed/inventory ledger pair. |
| Repeatable/economical | Partial | Repeatable, but the mint makes the economics unreliable. |

## Trace

- **Tool/schema:** `graze_cover_crop` writes the herd; `get_herd_status` reads it (`src/farmbench/tools/registry/foundation.ts:140`).
- **Registration/availability:** graze is livestock-gated (`src/farmbench/tools/registry/intercropping.ts:53-54`).
- **Handler/engine mutation:** `grazeCoverCrop` adds `consumedKgHa * areaHa` to `feedReserveKg`, the same mass times nominal 30 cents/kg to `feedReserveValueCents`, and `manureKgHa * areaHa` to `manureKg` (`src/farmbench/engine/intercropping.ts:397-409`).
- **Scheduler/Night caller:** `advanceHerdForTick` is the Night herd path (`src/farmbench/engine/livestock-tick.ts:729`). It computes reserve feed consumed as `(herd.feedReserveKg + winterTopUpKg - updated.feedReserveKg)` and posts the consumed value to feed/inventory (`src/farmbench/engine/livestock-tick.ts:538-544`, `682-699`).
- **Persisted state/invariants:** `feedReserveKg`, `feedReserveValueCents` and `manureKg` are non-negative guarded (`src/farmbench/engine/state/invariants.ts:1463-1469`; `src/farmbench/engine/state/invariants-livestock.ts:324`).
- **Observation/alert:** `reserveCoverageDays` projects cover and returns infinity at zero need (`src/farmbench/engine/livestock-reserves.ts:274-294`); `reserveQualityReport` raises low-quality, frozen-water and under-one-day alerts (`297-350`).
- **Ledger/NAV:** feed reserve value is included in the inventory NAV bucket (`src/farmbench/engine/scoring.ts:565-573`); consumed value is later expensed against inventory (`src/farmbench/engine/livestock-tick.ts:682-699`).
- **Allocation authority:** the prompt's `allocateSequentialShares` is now a deprecated alias of `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`, `545-548`). The live roll-up uses the proportional authority (`669-700`).
- **Manure handling economics:** `manureHandlingEconomics` is pure and advisory; its only caller is the `manage_livestock` read (`src/farmbench/tools/livestock/registry-livestock.ts:3075`), not Night settlement (`src/farmbench/engine/grazing.ts:762-810`).
- **Source symbol:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`.
- **Evidence class:** source-verified.

## Stage result

The herd accounting plumbing is live: reserve value is consumed by the tick and projected by the reserve report. The graze source itself over-credits mass (IC-60-1), so downstream herd economics inherit that error. `manureHandlingEconomics` is correctly treated as advisory, not settlement.
