# Stage 5 — Cure and store

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `src/farmbench/tools/registry/storage.ts#storageToolEntries`: `manage_storage` (order 25, M/A/E), `store_grain` (26), **`store_root_crop` (26.5, domain `storage`, action `store_root_crop`, phase `M/A/E`, definition `storage.ts:2794-3122`)**, `hold_produce` (26.6), `configure_root_store` (26.7). `build_root_storage` is in `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (order 59.7, domain `operations`, M/A/E, `:557-662`). No hand-written `inputSchema` on `store_root_crop`; generated schema keys come from `input-schema-fallbacks.json` generic list narrowed by `registry.ts#mutationToolArgKeys`. | source-verified |
| Availability | No `available`/prerequisite flag on any root tool; admitted by phase (`M/A/E`) and `availableToolsForState` (`registry.ts:1054-1066`). | source-verified |
| Handler body | `store_root_crop` `invoke` `storage.ts:2803-3120`: reads `lotId`, `structureId`, `temperatureC`, `relativeHumidityPct`, `ventilationOn`, `clampCondition`, `frostProtection`, `clampHoldDays`; validates cellar readings (`:2823-2844`), `clampCondition` enum (`:2845-2859`), root crop/profile + `root_crop` flag (`:2877-2900`), root weight unit (`:2901-2911`), quality record (`:2912-2924`), clamp hold 10-30 integer (`:2939-2962`), structure resolution (`:2963-2990`), structure unit/capacity (`:2994-3021`), cwt capacity (`:3022-3048`), then writes `storageQuality` (`:3052-3079`). | source-verified |
| Structure creation / cost | `findOrCreateRootStructure` (`storage.ts:452-562`) reuses a root-unit structure with room or mints `ROOT-STORAGE-n` (`nextRootStructureId`, `storage-logistics.ts:193-207`) and funds it via `fundRootStore` ledger `structures` debit / `cash` credit (`storage-logistics.ts:227-249`). Quote = `rootStoreBuildQuoteCents` (`:171-190`) from published bin-capital band (400-550¢/bu midpoint 475) × 60 lb/bu-equivalent. `build_root_storage` does the same explicitly and ignores caller `costCents` (`operations.ts:643-657`). Insufficient cash / no operator → `state` unchanged. | source-verified |
| Capacity conversion | `rootQuantityCwt` (`storage-logistics.ts:141-145`), `rootOccupancyCwt` (`:257-275`); `store_root_crop:3031` rejects `CAPACITY_EXCEEDED` with derived bu-equivalent overflow (`:3040-3044`). | source-verified |
| F24-01 (prior High) | **Resolved in current source.** `frostProtection:true` and `clampCondition:'protected'` are echoed in `ignoredArgs` (`storage.ts:2932-2935, 3099-3101`) and never written; `clampProtectionBasis` is `'paid'` only when `quality.clampCondition==='protected'` (`:2925-2931`), and the sole writer of `protected` is the paid `protectClampPaid` (`PROTECT_CLAMP_COST_CENTS=1_200`, `:272, 281-376`) → `protectClampLot` (`crop-quality.ts:2557-2582`). Adverse caller states `warm`/`wet`/`frozen` and `clampHoldDays` are still persisted free (`:3064-3067`) but are self-harming, not a value exploit. | source-verified |
| Scheduler / Night caller | `agronomy.ts#createAgronomySystem` Night pass `agronomy.ts:2194-2200` calls `advanceStoredCropQuality(state.inventory, clock, state.structures)`, then `applyRootFrostExposure` (`:2203-2209`). `market-system.ts:602-611` skips root units in the grain-shrink pass — single root decay writer. `advanceStoredCropQuality` (`crop-quality.ts:1264-1631`) applies storability-based monthly loss, potato cellar rot (`:1460-1473`), cellar temp/RH and clamp multipliers (`:1474-1506`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` `:269-276`), structure condition and ventilation (`:1487-1497`), sugar-beet sucrose/tare decay and regrade (`:1579-1612`), integer quantity/value shrink and zero-lot drop (`:1615-1630`). | source-verified |
| Persisted state & invariants | `InventoryLotState.storageQuality` (`state/storage-state.ts`), fields `storability`, `curingDays`, `storedYearIndex`, `storedDay`, `clampCondition`, `clampHoldDays`, `ventilationOn`, `holdingTempC`, `holdingRhPct`, `sugarContentPct`, `tarePct`, `cellarRotPct`. Invariant `assertStorageQuality` (`invariants-sensing-marketing-water.ts:174-212`) validates clamp enum and 0..1 shares; `clampHoldDays` is not validated there (F24-16). | source-verified |
| Observation / alert | `get_storage_status` root rows (`observability.ts:303-341`), `get_inventory` raw lots (`observe.ts#get_inventory:421-444`), `observe.ts#v6ObservationViews` `rootLotQuality`/`rootHolding`/`clampOverrun` (`:700-707`), `rootHoldingAlerts` (`crop-quality.ts:419-466`). Root stores are **absent** from `storageIntakeRuleReadout` (`storage.ts:151-247`, filters `capacityUnit==='bu'` at `:205`). | source-verified |
| Ledger / NAV settlement | Root store is a NAV structure at `resaleValueCents = costCents` (`operations.ts:627`; `scoring.ts#structureNavBasisCents:431-437`, structures bucket `:790-796`). Night decay rewrites lot `valueCents` (cash-neutral); sale posts cash. No free protection charge remains. | source-verified |

**Catalog facts (committed-artifact):** `catalog/data/grain-handling.json` root profiles: `potato` handling_class `root`, safe temp `{4,10}`, safe RH `{90,95}`, no moisture gate; `sugar_beet` handling_class `root`, no safe temp/RH, no elevator gates.

## Grain-only separation (explicit proof)

- `drying.ts#safeStorageMoisture` is called only inside `storage.ts#dryBatch` (gated to `bu` by `destinationMismatch`, `storage.ts:1286-1292`), `estimateStorage` (`:2270`) and `clearWetClockIfDry` (`drying.ts:450`, filters grain/oilseed handling classes `:442-447`). `store_root_crop` never calls it; root profiles have `safe_storage_moisture_pct: null`.
- `binPrepSpoilageMultiplier` (`storage-logistics.ts:674-704`) has exactly one production caller, `market-system.ts:623-632`, **after** the root early-return at `:609-611`. It is never applied to root lots.
- `manage_storage action=prep_bin` refuses non-`bu` structures (`storage.ts:841-850`: "bin prep applies to bushel-capacity bins only"); `bin_prep_status` likewise filters `capacityUnit==='bu'` (`:1004-1009`); `dryBatch` refuses non-`bu` lots (`NON_GRAIN_LOT`, `:1180-1191`).

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | **GAP (High)** | Provider schema omits `clampCondition`, `clampHoldDays`, `frostProtection`, `ventilationOn`; dispatcher rejects them at `validateToolArgs` (`tool-validation.ts:306-316`) because they are absent from `VALIDATION_ARG_KEYS` (`registry.ts:638-649` ← `ALL_TOOL_ARG_KEYS`). Handler's careful validation is reachable only via direct `invoke`. `temperatureC`/`relativeHumidityPct` do pass (present in `raw.all`). See F24-02. |
| Reachable | PASS (core) / GAP (options) | `lotId` + `structureId` suffice to store; optional quality controls are not agent-expressible. |
| Executed | PASS | Handler mutates structure/inventory/ledger; auto-create funds a real structure. |
| Effective | PASS with gap | Night decay, rot, sucrose/tare, capacity all effective; `clampHoldDays` is persisted but inert (F24-05). |
| Observable | PARTIAL | `v6`/`get_inventory` show root state; `get_storage_status` omits clamp/sugar/tare, intake readout omits root stores, no projected frost loss (F24-11, F24-13, observation gaps). |
| Settled | PASS | Structure cost posted once; protection costs 1,200c only via `protect_clamp`; no free `protected`. |
| Repeatable | PASS | Monotonic `targetLoss` vs `previousLoss`; deterministic frost notice id; duplicate-id guard on build. Latent `workingState` rollback pattern on post-auto-create rejection branches (F24-16). |

## Related findings

F24-01 (Resolved), F24-02 (High), F24-05, F24-11, F24-12, F24-13, F24-16, F24-19.
