# Gate 6 — Observable and actionable

## Verdict

**Pass.** The earliest hazards — wet fill, wet-limit breach, silo heating, co-storage heating contagion, dust load, failed inspection/structure, storm/flood damage, pest spread, and sample-grade risk — each reach at least one observation surface and one resolvable enabling tool before or at the first loss. Evidence class `source-verified`.

## Observation surfaces

| Surface | What it exposes | Enabling tool resolution | Source (all `source-verified`) |
|---|---|---|---|
| `get_storage_status` read | Per-lot moisture, wet-holding hours/limit, mycotoxin index, silo heating, next-day spoilage %, sample-grade suspicion, aeration equilibrium from today's weather; `grainTemperatureSource` shows provisional vs reading | `manage_storage` / `sell_spot` / `store_grain` as applicable | `tools/registry/observability.ts#getStorageStatus`; `drying.ts#preSaleStorageRiskView` |
| `get_bin_safety_status` read | Entry safety (oxygen, harness, standby observer), per-lot bin dust/fire risk, advisory/loss flags, crust proxy, grade, wet limit | `manage_storage`; `bin_entry`; `get_storage_status` | `tools/registry/infrastructure.ts#get_bin_safety_status`; `bin-entry.ts#binSafetyStatus` |
| Observation storage slice | Structure condition/capacity/used/free, prep freshness, storm damage, flood protection, inspection due day, lot risk summary/status | `store_grain` / `store_root_crop` / `manage_storage` / `sell_spot` | `engine/observe-views-slices.ts#grainStorageView`; `engine/observe.ts#buildObservation` |
| Night notices | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_HEATING_CONTAGION`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `STORAGE_ENTRY_REFUSED`, `STORAGE_PEST_SPREAD`, `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_INSPECTION_DUE`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` | `observe-alerts.ts` code-to-tool map (`WET_HOLDING_LIMIT`/`SILO_HEATING`/`STORAGE_DUST_WARNING` → `manage_storage`; `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`; `STRUCTURE_STORM_DAMAGE` → `repair_structure`; `FLOOD_ASSET_DAMAGE` → `protect_flood_assets`) and `resolveEnablingTool` alias normalization | `engine/market-system.ts`; `infrastructure-assets.ts#applyStorageNightTail`; `observe-alerts.ts` |
| `get_infrastructure_status` | `failed`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, blocking code/ids and next tool | `repair_infrastructure_asset` / `inspect_infrastructure_asset` | `tools/registry/infrastructure.ts#get_infrastructure_status` |
| `get_structure_status` | Condition, `stormDamagePct`, `floodProtected`, cause, resale and enabling tool | `repair_structure` (or `sell_structure` at full condition) | `tools/registry/infrastructure.ts#get_structure_status` |
| `get_winterisation_status` | Field irrigation winterisation deadline/day/overdue and burst repair cost | `winterise_irrigation` | `tools/registry/infrastructure.ts` |
| `get_infrastructure_status` / storage slice | Inspection due day and overdue | `inspect_infrastructure_asset` | `land-water.md`; `observe-views-slices.ts#grainStorageView` |

## Earliest actionable alerts (ordered by onset)

| Trigger | Earliest alert | Time basis | Actionable tool |
|---|---|---|---|
| Bin dust load ≥40 (moisture ≥~20.7%) | `STORAGE_DUST_WARNING` / storage slice `watch` | Same Night (and safety read) | `manage_storage clean_bin` |
| Wet lot stored above profile safe moisture | `get_storage_status` `wet_holding`; storage slice `wetHolding` | Immediate on store | `manage_storage dry_batch` / `aerate` |
| Wet clock reaches limit | `WET_HOLDING_LIMIT` notice (escalated high) | Same Night | `manage_storage` |
| Moisture >20%, 25 °C, >24 h | `SILO_HEATING` notice + `siloHeatingRisk` readout | At the Night after >24 h | `manage_storage aerate` / `dry_batch` |
| Co-resident heating lot | `STORAGE_HEATING_CONTAGION` notice | Same Night as heating | `manage_storage` (aerate/dry/move) |
| Dust load ≥60 | `STORAGE_ENTRY_REFUSED` / refusal reasons | `enter_bin` call | `manage_storage clean_bin` |
| Inspection due (day 160 `grain_bin`, day 210 `silo`) | `INFRASTRUCTURE_INSPECTION_DUE` notice + storage slice `inspectionDue` | Day 160/210 Night | `inspect_infrastructure_asset` |
| Asset failure | `INFRASTRUCTURE_FAILED` + kind code | Failure Night | `repair_infrastructure_asset` |
| Storm/flood damage | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` | Event Night | `repair_structure` / `protect_flood_assets` |
| Pest spread ≥40 | `STORAGE_PEST_SPREAD` | Night population threshold | `manage_storage bait` |
| Sample-grade suspicion | `get_storage_status` `sampleGradeSuspected`; lot sale grade `sample` | Before sale | `manage_storage aerate`/`dry_batch` / `move` to isolate |

## Gaps / caveats

- Some notices carry the deadline in prose rather than a structured field (e.g., `SILO_HEATING` states the price but not an explicit remaining-hours deadline); the linked `get_storage_status` read publishes `wetHoldingLimitHours` for the exact bound.
- Pest contamination has a buyer-side refusal only at `haul_load` (F-02); before the haul the agent sees `STORAGE_PEST_SPREAD` and `storagePestExposure` in `bin_prep_status`, plus `pestContaminated` on stock, so observation exists even though the sale gate does not.
- `SILO_HEATING_EVENT_PROPOSAL` is not wired; the notice is the live signal.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_storage_status`, `get_bin_safety_status`, `get_infrastructure_status`, `get_structure_status`, `get_winterisation_status`, `manage_storage bin_prep_status` |
| Registration / availability predicate | Observability/read tools phase `*`; always available on standard farm |
| Handler | `getStorageStatus`, `get_bin_safety_status`, infrastructure/slice projections |
| Engine mutation | Read-only projections; notices are written by Night/event/handler paths |
| Scheduler / Night caller | `markets` and `scheduler` Night notices; `events` storm/flood notices; `observe.ts#buildObservation` |
| Persisted state | `notices`, `inventory`, `structures`, `extendedSystems.infrastructure`, `safety` |
| Observation / alert | Listed read tools and Night notices; `noticeEnablingTool` resolves to registered ids via `observe-alerts.ts` |
| Recovery action | Every alert names a resolvable enabling tool (`manage_storage`, `repair_infrastructure_asset`, `repair_structure`, `protect_flood_assets`, `inspect_infrastructure_asset`) |
| Buyer / disposal gate | Observation exposes grade/sample/pest status before sale; outlet gates enforce the same persisted state |
| Ledger / NAV settlement | Read-only views do not post; they project persisted state and pending liabilities |
| Exact source symbol and evidence class | `observability.ts#getStorageStatus`; `observe-views-slices.ts#grainStorageView`; `infrastructure-assets.ts#storageDustStatus`; `observe-alerts.ts`; `source-verified` |

## Gate decision

- Observable and actionable: **Pass** — every material storage/drying failure has an observation path with cause, severity via notice code, ids and a resolvable enabling tool, before or at the loss.
