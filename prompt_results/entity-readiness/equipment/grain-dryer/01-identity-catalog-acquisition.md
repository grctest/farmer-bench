# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** — all claims **source-verified**; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | No `grain_dryer` catalog row; no acquisition tool. `buy_automation` is provider-visible but buys the *controller*, not the dryer. |
| Reachable | FAIL | No source path creates `state.dryer`; opening state has no dryer. |
| Executed | FAIL | No acquisition/build handler debits cash or owner hours for a dryer. |
| Effective | PARTIAL | `DryerState`/`DryerAssetState` fields exist and are validated when injected; the provisional dryer profile makes `dry_batch` work without the asset. |
| Observable and recoverable | PARTIAL | `assertDryerAssetState` validates presence; no status/acquisition observability (see GD-OBSERVE). |
| Settled and durable | FAIL | `scoreFarmRun` has no dryer bucket; disposal helpers are dead. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; asset cannot be bought or sold. |

## Complete trace

- **Public tool/action + schema.** `manage_storage` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, order 25) is the only drying mutation surface; its generated provider schema keys come from `input-schema-fallbacks.json#manage_storage` (includes `capacityBuPerHour`, `fuelLitresPerBu`, `dryingTempC`, `rateCentsPerBu` — all echoed as `ignoredArgs` by `storage.ts#1225-1231`). `buy_automation` (`operations.ts#706-764`) has schema keys `["action","assetKind","kind","linkedId"]` (`input-schema-fallbacks.json#buy_automation`), with **no dryer-specific key** as the prompt requires.
- **Registration / availability predicate.** `buy_automation` is a single entry (order 76, domain `operations`, phase M/A/E). `grain_dryer_controller` is one of `AUTOMATION_ASSET_KINDS` (`automation-profiles.ts#6-16`) with its own profile (`#118-128`, capital 900,000c, `ruleKind: 'overnight_work_continuation'`). `buyAutomationAsset` (`automation-assets.ts#147-199`) gates on duplicate, `scaleForAsset` (`#116-138`, acres basis, `minScale: 60`) and cash; opening `F-001` is 40 acres (`scenario.ts#710`).
- **Handler / engine mutation.** `src/farmbench/engine/drying.ts#39-42` defines `DryerState { capacityBuPerHour, fuelLitresPerBu }`; `src/farmbench/engine/state/types.ts#562-572` defines `DryerAssetState` (adds `id`, `conditionPct`, `outOfService`, `airTemperatureC`, `fuelGallonsAvailable`, `fullResaleValueCents`) and `#462-463` declares `FarmState.dryer?`. **No writer creates this field** in any reachable run: `scenario.ts#buildStartingState` contains no `dryer` token; the only assignments are refuel/burn in `storage.ts#692/#1443/#1666`. `src/farmbench/catalog/**` has **no** `grain_dryer` row (source-verified grep).
- **Provisional identity.** `storage.ts#resolveDryer` (571-583) falls back to 500 bu/h and 0.02 L/bu/point, so the *mechanic* runs without an asset; caller capacity/fuel are never consulted. `drying.ts#372/#389` publish the provisional capacity and calibrated fuel authority.
- **Invariants.** `assertDryerAssetState` (`state/invariants-extra.ts#1230-1259`) bounds capacity (0–100,000), fuel (0–100), condition, air temperature and fuel-on-hand **only when the asset exists**; invoked by `assertStateInvariants` (invariants.ts#236) and dispatcher post-invoke (dispatcher.ts#1620).
- **Ledger / NAV settlement.** None for the asset: `machinery.ts#dryerResaleValueCents` (2067), `#dryerAuctionSettlement` (2085) and `#withDryerDisposed` (2096) have no callers; `scoring.ts#scoreFarmRun` contains no `dryer` token. `resaleValueAtCondition`/`auctionRealisedGrossCents` have live callers only for machines/structures.
- **Observation / alert.** None specific to the dryer (GD-OBSERVE). `_elysia/app/src/sessions/observation.ts#4176` has `dryerAssetView`, but receives an absent `state.dryer`.
- **Evidence class:** source-verified throughout; catalog absence is source-verified grep.

## Entity-specific checks

- One stable ID? **No** — no catalog id and no state id can be minted by a tool.
- Controller a shadow registration? **No** — distinct kind/profile/effect case; but dead in every fresh run (GD-CTRL).
- Acquisition debits cash and owner hours once? **No path exists.**
- Provisional vs calibrated visible? Partially: `drying.ts#372` provisional capacity, `calibrated-livestock.ts#668` band, `storage.ts#2215-2229` publishes catalog fuel range.
- Caller can set favourable capacity/fuel? **No** — `storage.ts#1225-1231` echoes those keys as `ignoredArgs`.

## Findings

- **GD-06 / GD-ASSET-DEAD — High** — asset cannot be acquired, sold or valued.
- **GD-CTRL — High** — controller is distinct but permanently idles without a dryer.
- **GD-CALIBRATION — Low** — no reachable calibration action.

Back to the [pack index](../README.md).
