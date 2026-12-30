# Cure and store

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical. Horizon:
365 days. Runtime probe: not performed.

## Scope

optional `build_root_storage`, then `store_root_crop`; verify catalog `handling_class=root`,
curing/storability fields, weight-capacity conversion, structure creation/cost, and Night
`advanceStoredCropQuality`. `manage_storage prep_bin` is a bushel-bin action, not root preparation.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Build root store | `build_root_storage` / `build_root_storage` | `capacityUnit`/`unit` (`cwt`\|`t`\|`short_ton`), `capacity` (>0), `structureId`/`id`, `name`; caller `costCents` ignored | `operationsToolEntries` order 59.7, domain `operations`, phase `M/A/E` | Validates unit/capacity, prices via `rootStoreBuildQuoteCents`, checks cash + 16 h wellbeing, duplicate id, then `fundRootStore` | Adds `StructureState` with `capacityUnit` = lot unit, `condition: 100`, `resaleValueCents: costCents`; debits `structures`/credits `cash` | Agronomy Night reads `condition` via `rootStructureConditionFactor` (no producer lowers it — F24-13) | `state.structures` invariant `assertStructures` (capacity/condition/resale bounded, unique id) | `get_observation`/`get_storage_status` lists structure; `get_inventory` shows `storageStructureId` | `structures` debit / `cash` credit (`fundRootStore`); NAV values structure at `resaleValueCents` | `tools/registry/operations.ts#build_root_storage`; `engine/storage-logistics.ts#rootStoreBuildQuoteCents`, `#fundRootStore`, `#nextRootStructureId` | source-verified |
| Auto-create root store on store | `store_root_crop` | — | Same tool; if no fitting structure exists | `findOrCreateRootStructure`: chooses existing same-unit structure with room, else creates capacity = `max(1000, ceil(lotCwt×2))` and funds it; refuses `INSUFFICIENT_CASH` / `NO_OPERATOR` (16 h) | Adds structure + funds as above | — | As above | As above | As above; auto capacity doubles capital (F24-12) | `tools/registry/storage.ts#findOrCreateRootStructure` | source-verified |
| Store root lot | `store_root_crop` / `store_root_crop` | Generated closed schema keyed by `TOOL_ARG_KEYS_BY_NAME['store_root_crop']`: `lotId`/`lot_id`, `structureId`, `temperatureC`, `relativeHumidityPct`, `ventilationOn`/`ventilation_on`, `clampCondition`, `clampHoldDays`, `frostProtection` | `storageToolEntries` order 26.5, domain `storage`, phase `M/A/E` | Validates: root catalog profile (`handling_class=root` + `root_crop`), root unit, `storageQuality.storability` + stored date, clampHoldDays 10–30, matched structure unit, capacity; persists conditions | Sets `lot.storageStructureId`; updates `storageQuality`: stored dates preserved, `clampCondition` only from observed warm/wet/frozen, `clampHoldDays`, `ventilationOn`, optional `holdingTempC`/`holdingRhPct` | Night agronomy → `advanceStoredCropQuality` | `storageQuality` invariant: `storability`/`storageLossPct` 0..1, `clampCondition` enum, `clampHoldDays` 10..30 safe integer, temp −30..50, RH 0..100, stored date ordering | `get_inventory` (storability, curingDays, clampCondition, holding temp/RH, ventilation), `buildObservation` `rootLotQuality` + `CLAMP_HOLD_EXCEEDED` | No cash at store (capacity/condition); owner-hours on auto-build only | `tools/registry/storage.ts#store_root_crop`; `engine/storage-logistics.ts#rootQuantityCwt`, `#rootOccupancyCwt`, `#rootQuantityFromCwt` | source-verified |
| Freeze/ignore caller protection | `store_root_crop` | `clampCondition: 'protected'`, `frostProtection: true` | Same as above | Caller "protected"/`frostProtection` never sets protected; `clampProtectionBasis: 'caller-request-ignored'`, `ignoredArgs` echoed | `clampCondition` stays undefined; no protection | — | Stored exactly as unprotected | `ignoredArgs` in response | None | `tools/registry/storage.ts#store_root_crop` (F24-01 resolved) | source-verified |
| Paid clamp protection | `manage_storage action=protect_clamp` | `action: 'protect_clamp'`, `lotId` | `storageToolEntries` order 25, domain `storage`, phase `M/A/E`; root lot with storability required | `protectClampPaid`: refuses non-root, `NO_ROOT_QUALITY`, already-protected, insufficient cash; charges 1,200 c | `protectClampLot`: `storability` +0.1 capped 0.95, `clampCondition: 'protected'`; posts 1,200c `storage` debit / `cash` credit | Night frost + decay read `clampCondition` | `storageQuality.clampCondition === 'protected'` (invariant) | `frostProtected: true` in `buildObservation.rootLotQuality` | 1,200c once per lot (`postLedgerEntry`) | `tools/registry/storage.ts#protectClampPaid`; `engine/crop-quality.ts#protectClampLot` | source-verified |
| Night decay | `advance_stored_crop_quality` (Night) | — | `agronomy` tick, `completedClock.phase === 'night'` | Calls `advanceStoredCropQuality(inventory, clock, structures, state)` | Root lots: `idealMonthlyLoss = clamp((1−storability)×30, 0.01, 0.12)`; potato-only `cellarRotPct` + `rootCellarConditionMultiplier`; `clampMultiplier`; `rootStructureConditionFactor`; `ventilationFactor` (1.5 if off); `targetLoss = max(1−(1−monthlyLoss)^(elapsed/30), potato bruise floor)`, cap 0.95; quantity/value shrink by `keep`; `regradedRootGrade`; sugar sucrose falls/tare rises; drops zero-quantity lots | `engine/agronomy.ts` Night block | `storageQuality.storageLossPct`, `cellarRotPct`, sugar/tare; breakpoint invariants; no ledger posting (F24-07) | `get_inventory` `storageLossPct`, grade; quantity | NAV inventory decreases; **no `postMarketRealizedLoss` for root shrink (unlike grain)** | `engine/crop-quality.ts#advanceStoredCropQuality`, `#rootCellarConditionMultiplier`, `#potatoCellarRotSharePct`; `engine/agronomy.ts` | source-verified |
| Frost exposure | Night | — | Same night block, after decay | `applyRootFrostExposure` on root lots not `clampCondition === 'protected'` when `tMinC < 0`: loss = `clamp(−tMinC×0.005, 0, 0.05)` per night; shrinks quantity/value; regrades; creates `ROOT_FROST_EXPOSURE` notice (enablingTool `configure_root_store` — F24-06) | `crop-quality.ts#applyRootFrostExposure`; `agronomy.ts` | Notice `ROOT_FROST_EXPOSURE`; lot `storageLossPct` raised | `get_notices`; `get_inventory` | Value/quantity shrink; NAV drop | `engine/crop-quality.ts#rootFrostExposureLossPct`, `#applyRootFrostExposure` | source-verified |
| Correct cellar readings | `configure_root_store` | `lotId`, `temperatureC`/`holdingTempC`, `relativeHumidityPct`/`humidityPct`, `ventilationOn` | `storageToolEntries` order 26.7, domain `storage`, phase `M/A/E` | Validates root unit, storability, catalog root profile, physical bands; records readings; flags out-of-band (`ROOT_STORAGE_SETTING_OUT_OF_BAND`, enablingTool `sell_spot`) | Updates `holdingTempC`, `holdingRhPct`, `ventilationOn` | Night potato cellar multiplier reads them | `storageQuality` invariant bands | Returned `withinCatalogBand` + alert; `get_inventory` | None | `tools/registry/storage.ts#configure_root_store` | source-verified |
| Grain-only bin prep excluded | `manage_storage action=prep_bin` | `action: 'prep_bin'`, `structureId` | Same tool | Refuses non-`bu` structure (`bin prep applies to bushel-capacity bins only`); `binPrepSpoilageMultiplier` is only invoked in `market-system`, which returns root weight lots early | None | — | None | Refusal is explicit | None | `tools/registry/storage.ts#prepBin`; `engine/market-system.ts` root skip; `engine/storage-logistics.ts#binPrepSpoilageMultiplier` | source-verified |
| Observation / alerts | `get_observation`, `get_inventory` | — | `buildObservation` read path | `rootHoldingAlerts` (`sell_spot` enabling) + `rootLotQuality` + `clampOverrun` (`CLAMP_HOLD_EXCEEDED`, enabling `deliver_to_coop` — F24-06) | None | — | — | `rootLotQuality` rows include clampDays, clampHoldDays, frostProtected, storageLossPct, sugar/tare | None | `engine/observe.ts` root block; `engine/crop-quality.ts#rootHoldingAlerts` | source-verified |

## Trace

1. **Catalog truth.** `grain-handling.json` has `handling_class: "root"` rows for `potato`
   (`short_term_holding_hours` 168–336, safe temp 4–10 C, safe RH 90–95%) and `sugar_beet`
   (`short_term_holding_hours` 240–720, temp/RH `null`).
2. **Create structure.** `rootStoreBuildQuoteCents` converts capacity to cwt → 60 lb/bu equivalent →
   applies the calibrated bin capital band (`COMPUTE` midpoint ~475 c/bu). `fundRootStore` posts
   `structures`/`cash`. A structure's `condition` stays 100 unless something else damages it.
3. **Store.** `store_root_crop` validates the catalog root profile, root unit, and persisted
   storability/date record, then resolves or creates a same-unit structure and checks occupancy in cwt.
   It records only observed `warm`/`wet`/`frozen` clamp conditions; callers cannot request a
   `protected` clamp or free frost protection (F24-01 fixed). `clampHoldDays` is a whole number 10–30
   defaulted from the lot's curing window.
4. **Protection.** The only paid protection is `manage_storage action=protect_clamp`
   (`protectClampPaid`): 1,200 c, +0.1 storability (cap 0.95), `clampCondition = 'protected'`, once.
5. **Night decay.** `advanceStoredCropQuality` is the single writer for root shrink, called from the
   agronomy Night block. `market-system` explicitly returns early for root weight units so there is no
   second shrink. Cumulative `storageLossPct` drives grade (`regradedRootGrade`), quantity/value shrink,
   and sugar sucrose/tare decay. It leaves the ledger untouched (F24-07).
6. **Frost.** After decay, `applyRootFrostExposure` prices sub-zero nights on unprotected root lots
   (0.5%/°C, cap 5%) and emits `ROOT_FROST_EXPOSURE`. Its `enablingTool` is `configure_root_store`,
   which cannot protect the clamp (F24-06).
7. **Observability.** The observation includes `rootLotQuality` (clampDays, clampHoldDays,
   frostProtected, storageLossPct, sugar/tare) and the `CLAMP_HOLD_EXCEEDED` alert. The alert names
   `deliver_to_coop`, which rejects root lots because it requires `unit === 'bu'` (F24-06).
8. **Grain separation.** `prep_bin` rejects non-bu structures; `binPrepSpoilageMultiplier` is never
   applied to root lots; `safeStorageMoisture` is never consulted for root storage.

## Stage verdict

**Exposed / reachable / executed (source-verified); partially effective.** The cure/store/protect and
Night-decay loop is real and wired, with correct cwt/t conversions and grain-only separation. The
effectiveness of storage economics is damaged by F24-02/F24-05; recovery hints are wrong in F24-06; the
ledger is silent in F24-07; and several Low drifts (F24-09, F24-11, F24-12, F24-13) remain. Runtime not
re-probed.
