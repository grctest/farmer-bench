# Stage 9 — Interaction with crops, livestock and storage

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: dried lot moisture is persisted from `estimateDrying`; `grainGradeAfterDrying` upgrades `high moisture` to a numbered grade; mycotoxin >= 50 forces `sample` at sale through `settledLotPriceCents`; dry-matter conservation is in `estimateDrying`. However `advanceStoredCropQuality`/`grainGradeAfterStorageDays` do not age grain lots (only lots with `storageQuality`, i.e. roots/forage), and heat damage above 60 °C is caller-controlled (DRYER-006).
- Economic result: grade/moisture/settlement are live and state-derived; profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Dried lot moisture persisted from `estimateDrying` | source-verified | `dryGrainLot` writes `moisturePct: estimate.targetMoisturePct` `drying.ts:363-370`; `dryBatch` writes graded lot `storage.ts:430-438,557-563` | pass |
| `advanceStoredCropQuality`/`grainGradeAfterStorageDays` govern stored grain grade | source-verified | `advanceStoredCropQuality` `crop-quality.ts:465-510` only acts on lots with `storageQuality`; grain `store_grain` never writes `storageQuality` `storage.ts:1301-1312`; `grainGradeAfterStorageDays` `:905-920` | **fail** for grain (DRYER-007) |
| Mycotoxin >= 50 pushes lot to sample grade at sale | source-verified | `markets-tool-sell-spot.ts:381-393,426-432`; threshold constant `drying.ts:562`; observation `observe-views.ts:393-399` | pass (DRYER-013 for hardcoded 50) |
| Drying is dry-matter conserving apart from shrink | source-verified | `outputQuantityBu = qty*(100-m)/(100-t)` `drying.ts:96-98`, rounded `storage.ts:429` | pass |
| Heat damage above 60 °C persists onto lot and sale price | source-verified | `heatDamageShare` `drying.ts:767-779`; haircut in `dryBatch` `storage.ts:441-449`; `grade='heat_damaged'` | partial (caller-controlled — DRYER-006) |
| Same bushels cannot be fed to livestock and sold as graded grain | source-verified | sale paths consume inventory by lot id (`consumeInventoryQuantity` `storage-logistics.ts:339+`); feed paths consume via their own seams — dry batch never mints a parallel lot | pass |

## Full trace

- **Public tool/action + exact schema** — `manage_storage dry_batch` keys `lotId`/`targetMoisturePct`; `store_grain` `lotId`/`structureId` (`storage.ts:1053-1323`); `sell_spot` `lotId`/`lot_id`, `quantity`, `scheduleHaul` (`tools/input-schema-fallbacks.json`); `get_storage_status` readOnly [source-verified].
- **Registration / availability predicate** — storage/observability/markets entries assembled by `TOOL_REGISTRY` `tools/registry.ts:380-429`; no dryness predicate on `sell_spot` beyond elevator gates (`markets-tool-sell-spot.ts:301-320`) [source-verified].
- **Handler** — `dryBatch` regrades and revalues (`storage.ts:430-449`); `sell_spot` derives `effectiveGrade` from mycotoxin and settled price (`markets-tool-sell-spot.ts:381-439`); `store_grain` stamps wet-holding clock (`:1247-1299`) [source-verified].
- **Engine mutation** — lot `grade`/`moisturePct`/`valueCents` updated; `advanceStoredCropQuality` called at Night from `engine/agronomy.ts:1365` but skips grain lots; `grainNightShrinkLoss` reduces quantity (`market-system.ts:326`) [source-verified].
- **Scheduler / Night caller** — `runTick` order `engine/tick.ts:26-43`; agronomy Night call `agronomy.ts:1365`; market Night shrink `market-system.ts:326` [source-verified].
- **Persisted state + invariants** — `InventoryLotState.grade`/`moisturePct`/`storageQuality`/`dryingFeePaidCents` (`state/storage-state.ts:21-49`, `drying.ts:363-370`); invariant sweeps `invariants.ts:892-902` [source-verified].
- **Observation / alert** — `get_storage_status` publishes sample-grade suspicion and wet clock (`observability.ts:123-177`); saleable-lot view publishes grade/spot quote (`observe-views.ts:340-410`) [source-verified].
- **Ledger / NAV settlement** — drying fee `storage`/`cash` (`storage.ts:460-474`); sale revenue net of elevator drying fee (`markets.ts:710,739-744`); stored-lot value in NAV inventory bucket (`scoring.ts`) [source-verified].
- **Exact source symbols** — `dryGrainLot` (`drying.ts:335-376`); `grainGradeAfterDrying` (`crop-quality.ts:889-903`); `grainGradeAfterStorageDays` (`:905-920`); `advanceStoredCropQuality` (`:465-510`); `mycotoxinRiskIndex` (`drying.ts:565-585`); `sellSpot` grade gate (`markets-tool-sell-spot.ts:381-439`); `consumeInventoryQuantity` (`storage-logistics.ts:339+`); `advanceStoredCropQuality` Night caller (`agronomy.ts:1365`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | storage/sale/read tools exposed [source-verified] |
| Reachable | Pass | wet lot → dry lot → bin/buyer reachable [source-verified] |
| Executed | Pass | handlers mutate lot and ledger [source-verified] |
| Effective | Partially | grade/price real; stored grain ageing absent (DRYER-007) |
| Observable + recoverable | Pass | risk/grade/spot quote published [source-verified] |
| Settled + durable | Pass | fee and sale settle once [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-007 (Medium), DRYER-013 (Low). See `findings-and-fixes.md`.
