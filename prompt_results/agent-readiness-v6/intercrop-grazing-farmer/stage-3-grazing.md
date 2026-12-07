# Stage 3 - Grazing

Graze standing companion forage into a herd reserve with `graze_cover_crop`, respecting rest, residual and ruminant gates.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Registered once at order 152 (`src/farmbench/tools/registry/intercropping.ts:46-85`). |
| Reachable | Pass | `available: state.livestock.length > 0`, prerequisite `livestock`; herd must exist, have head and be a ruminant. |
| Executed | Pass | Direct engine mutation through `grazeCoverCrop`; no work order. |
| Effective | Partial | Forage, feed reserve, manure and soil N change, but the forage/area unit is wrong and there is no cover regrowth during rest. |
| Observable/recoverable | Partial | Alert names the graze floor and missing herd; water-freeze refusal is specific. |
| Settled/durable | Pass | Labor posts to the ledger; feed value and manure persist on the herd. |
| Repeatable/economical | Fail for trust | The feed-value credit is area-scaled while the per-head forage constant is per hectare, making repeated grazing a large value mint. |

## Trace

- **Tool/schema:** `graze_cover_crop` (`M/A/E`), domain `field_work` (`src/farmbench/tools/registry/intercropping.ts:49-56`). Handler aliases `fieldId`/`field_id`, `herdId`/`herd_id`; `days` defaults to 1 (`57-64`).
- **Registration/availability:** order 152; `available` requires at least one livestock herd; `prerequisite: 'livestock'` (`src/farmbench/tools/registry/intercropping.ts:53-54`).
- **Handler:** calls `grazeCoverCrop(state, fieldId, herdId, days, state.clock, seed)`; `UNSUPPORTED_SPECIES` carries `enablingTool: buy_livestock` (`src/farmbench/tools/registry/intercropping.ts:62-82`).
- **Engine mutation:** checks standing companion or whole-field `cover_mix` stand, integer `days` 1..30, 21-day rest since the last record, herd existence/head/ruminant species, `checkRotation` with the day's `tMinC`, the 800 kg/ha graze floor and the eight-record cap; charges `max(1, round(consumedKgHa * 0.4))` labor; calls `grazePaddock`; writes the grazing record, applies manure N to soil, lowers `forageKgHa`, persists `coverGrazingPaddock`, credits `feedReserveKg`/`feedReserveValueCents` and `manureKg` (`src/farmbench/engine/intercropping.ts:254-429`).
- **Scheduler/Night caller:** none for the graze itself. `coverGrazingPaddock` is not advanced by `advancePaddocksNight`; the only rest growth is recomputed on the next graze by `coverPaddockFor` (`src/farmbench/engine/intercropping.ts:215-252`).
- **Persisted state/invariants:** `intercrop.grazing[]` or `coverGrazingHistory[]`, `coverGrazingPaddock`, `forageKgHa`, herd `feedReserveKg`, `feedReserveValueCents`, `manureKg`; grazing records are capped at 8 (`src/farmbench/engine/intercropping.ts:89-90`).
- **Observation/alert:** `intercropAlerts` reports below-floor cover with `get_intercrop_status`, and no herd with `buy_livestock` (`src/farmbench/engine/intercropping.ts:548-565`). `get_intercrop_status` reports rest days and parasite load (`src/farmbench/tools/registry/intercropping.ts:155-182`).
- **Ledger/NAV:** labor cost debits `labor`, credits `cash`; feed value enters `inventory` NAV through `feedReserveValueCents` (`src/farmbench/engine/intercropping.ts:410-416`; `src/farmbench/engine/scoring.ts:565-573`).
- **Source symbol:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; helpers `#coverPaddockFor`, `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`, `#restPaddockGrowth`.
- **Evidence class:** source-verified.

## Unit arithmetic (source-verified)

`consumedKgHa = min(available - 800, 25 * head * days)` (`src/farmbench/engine/intercropping.ts:337-340`). The same value is then multiplied by hectares for feed and manure (`349`, `397-408`):

- 100 acres = 40.47 ha, 1 cow, 30 days, available 2,400 kg/ha:
  - `consumedKgHa = 750` (25 x 1 x 30).
  - `addedFeedKg = 750 x 40.47 = 30,352 kg`.
  - `feedValueCents = 30,352 x 30 = 910,560 cents` (~$9,106).
  - labor charge = `750 x 0.4 = 300 cents` ($3).
- The per-head-day constant is documented as kg per head-day, not kg/ha per head-day (`src/farmbench/engine/intercropping.ts:95-96`; `lat.md/crops.md:103`).

This is a money-mint-scale NAV credit, not a plausible one-cow ration. It is IC-60-1.

## Rest and residual

- `coverPaddockFor` rest-grows with `rainMm: 0` and `nitrogenKgHa: 0` (`src/farmbench/engine/intercropping.ts:243-249`). `paddockGrowthKgHa` therefore returns 0 (`src/farmbench/engine/grazing.ts:190-195`), so rest advances the clock, parasites and ceiling only; standing forage does not regrow. The alert says to wait for regrowth (`src/farmbench/engine/intercropping.ts:549-555`), but no regrowth path exists. This is IC-60-2.
- `checkRotation` enforces fence, frozen water and 21-day rest (`src/farmbench/engine/grazing.ts:449-486`). `grazePaddock` resets rest to 0, degrades ceiling on residual below 8 cm and raises parasites (`243-307`).
- `grazeCoverCrop` does not pass the water argument to `grazePaddock`, so partial water freeze does not reduce intake; only `checkRotation`'s >=0.5 frozen refusal applies (IC-60-6).
