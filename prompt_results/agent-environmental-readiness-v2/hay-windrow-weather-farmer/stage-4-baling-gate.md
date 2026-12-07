# Stage 4 — Baling gate

Does the bale action refuse wet hay, respect storage capacity, mint provenance and an ordinary `hay` lot, and cap combustion loss?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_forage` bale action |
| Reachable | Yes | requires ready/salvage windrow |
| Executed | Yes | `baleForage` |
| Effective | Yes | refuses, prices, mints lot |
| Observable | Yes | code + enabling tool in refusal |
| Settled | Yes | storage cost paid, inventory added |
| Repeatable | Yes | canonical lot ids |

## Trace

- Handler: `baleForage` (`src/farmbench/engine/forage.ts:908`).
- Wet-hay refusal: `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` → `WET_BALING_COMBUSTION_RISK` (`:922`).
- Capacity: `storageCapacityAvailable` checked against `FORAGE_STORAGE_CAPACITY_KG`; refusal carries `nextStorage`/`enablingTool` (`:994`–`:1023`).
- Provenance lot: `canonicalForageInventoryLotId` + `ForageLotRecord` (`:1041`–`:1093`); product is `hay` (or `silage` only for `corn_silage`).
- Combustion cap: risk stamped from moisture (`:1027`); Night burn share capped at `FORAGE_COMBUSTION_MAX_LOSS_SHARE` 0.2 (`:154`, `:747`).
- Storage cost: `pay(... 'storage')` (`:1095`).
- Source symbols: `src/farmbench/engine/forage.ts:908`, `:922`, `:994`, `:1041`, `:1090`.
- Evidence class: source-verified.

## Notes

The gate is solid and caller-proof: moisture comes from the windrow, never from arguments. The `corn_silage` product branch (`:1048`) is unreachable because `FORAGE_CROPS` publishes only `alfalfa` and `cover_mix` and cuts are gated by `isForageCropId` (Low, FB56-L1). Moisture pricing is binary (×0.75 above the safe band) rather than continuous (Low, FB56-L3).
