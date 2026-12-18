# Stage 4 — Harvest (potato / sugar beet)

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` → `harvest_field` (order 18, domain `field_work`, phase `M/A/E`); generated closed schema includes `fieldId`/`field_id`, `cropId`, `headerId`, combine/frost/zone keys. Handler builds a harvest work order via `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`. | source-verified |
| Registration / availability | One registry entry; `TOOL_BY_NAME` asserts uniqueness at construction (`tools/registry.ts#TOOL_BY_NAME`, `tools.md#Tool registry`). No root-specific prerequisite; field-work domain is always admitted. `activate_work_order` binds resources before settlement. | source-verified |
| Handler → engine mutation | `crop-completion.ts#applyCropWorkOrderCompletion` dispatches to `crop-completion-harvest.ts#applyHarvestCompletion` (`crop-completion.ts:1833`); zoned path `crop-zone-commit.ts:418`. `harvest.ts#harvestToInventory` (`harvest.ts:808+`) is the single lot-mint choke point: re-rounds quantity, enforces `Number.isSafeInteger`, stamps `unit`, `grade`, `valueCents`, `storageQuality`. | source-verified |
| Root quality attach (exact lot) | `crop-quality.ts#harvestQualityOverlay` (`crop-quality.ts:855-1177`) is called at `crop-completion-harvest.ts:886-900`. Potato branch `:961-998` calls `potatoCureOutcome` (`:139-203`) with field blight pressure, soil temperature, excess-N factor, early-lift days; stamps `{cropId, storedYearIndex, storedDay, curingDays, storability, storageLossPct:0}`. Sugar-beet branch `:999-1026` calls `sugarBeetQuality` (`:323-355`) + `sugarBeetStorability` (`:547-571`); stamps `sugarContentPct`, `tarePct`, `storability`, `curingDays`. Grade is `worstGrade([...])` at `:1446-1464`; the same `storageQuality` is spread onto the lot appended at `:1603-1608, 1663`. | source-verified |
| Quantity / tare / damage | `harvestedQuantity = Math.max(0, Math.round(… × quality.quantityFactor × (1-stoneDockage) × …))` (`crop-completion-harvest.ts:1421-1431`). Sugar-beet `quantityFactor = 1 - tarePct/100` (`crop-quality.ts:1014`). Rock ingestion → `bruisePct` (`:1265-1274`) → `bruiseGrade` (`:1293-1300`) → `combinedGrade` → `worstGrade`. Lifter breakage for unscoped beet lifter `:1278-1287`. `harvestAllowed` / `checkApplicationLabel` PHI/REI gates (`application-constraints.ts:312-319, 519-647`) enforced by the harvest-completion PHI loop (`crop-completion-harvest.ts:861-885`). | source-verified |
| Scheduler / Night caller | Harvest is a work-order completion, not a Night system. `advanceStoredCropQuality` is **not** called at harvest; its sole live caller is the agronomy Night pass (`agronomy.ts:2194-2200`), followed by `applyRootFrostExposure` (`:2203-2209`). `market-system.ts:604-611` deliberately skips root units in the grain-shrink pass to avoid a second shrink. | source-verified |
| Persisted state & invariants | Lot fields: `unit` (`cwt` potato / `t` sugar beet via `crop-completion.ts:1152-1155` from catalog `yield_ceiling`), `quantity`, `valueCents`, `grade`, `bruisePct`, `storageQuality`. Invariants: `assertStateInvariants` (`invariants.ts:127-240`) checks unique lot ids and safe-integer/non-negative `valueCents` (`:1564, 1641-1645`); `cwt`/`t` are treated as fractional-capable units so no crash (`isFractionalInventoryUnit` `:1515-1521`). | source-verified |
| Observation / alert | `harvestReport` on the lot (`crop-completion-harvest.ts:1470-1573`); potato cure forecast `potatoFieldCureForecast` (`crop-quality.ts:229`), `get_field_status`/`get_crop_guide` expose readiness. `observe.ts#rootLotQuality` (`:462-502`) and `observe-views-slices.ts` publish quality once stored. | source-verified |
| Ledger / NAV settlement | Harvest lot `valueCents` feeds NAV inventory bucket (`scoring.ts#collectRawSums:771-779`); harvest completion posts cost/repair ledger entries via `postHarvestLedger` (`crop-completion-harvest.ts:553-573`). Sale remains the cash authority. | source-verified |

**Catalog facts (committed-artifact):** `catalog/data/crops/potato.json` yield ceiling `550 cwt/ac`, base price `1,200¢/cwt`, flag `root_crop`; `sugar_beet.json` yield ceiling `35 t/ac`, base price `4,800¢/t`, flag `root_crop`. `grain-handling.json` publishes `handling_class:"root"` profiles for both crops (potato safe storage 4-10 °C / 90-95% RH; no elevator moisture gates).

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | PASS | One `harvest_field` registration; exported work-order schema admits header/frost/zone alternatives. |
| Reachable | PASS | Work-order activation gate binds machine/operator; root field eligibility uses published windows. |
| Executed | PASS with gap | Quality/quantity/tare/grade execute; `holdingTempC`/`clampCondition` are intentionally not stamped at harvest (they begin at `store_root_crop`, `storage.ts:3060-3075`). |
| Effective | PASS with gap | Potato storability → valueFactor/grade; beet tare → quantity/grade/valueFactor. Bruise authority is triplicated and the overlay's stone/digger inputs are dropped at the live call (F24-04); `harvestAllowed` is duplicated in the completion loop (F24-09). |
| Observable | PASS | Harvest report + cure forecast + field status. |
| Settled | PASS | Book value persists on the lot; cash only at sale. |

## Root weight units

`storage-logistics.ts#isRootWeightUnit:136-138` admits `cwt`, `t`, `short_ton`; `#rootQuantityCwt:141-145` treats `t` as **metric tonne** (22.046226 cwt) and `short_ton` as 20 cwt. `application-constraints.ts#isRootWeightLot:1932-1937` gates sale redirect and Night decay on `productId ∈ {potato,sugar_beet}` + root weight unit. Safe-integer rounding is enforced at `harvest.ts:843-849`. **Unit drift:** `crop-completion.ts#residueKgHaForHarvest:549-550` treats `t` as a US short ton (907.18474 kg) — see F24-03.

## Related findings

F24-03 (unit inconsistency), F24-04 (bruise authority divergence), F24-09 (PHI authority duplication), F24-10 (potato outlet refusal advisory-only). Clamp terms are intentionally first stamped by `store_root_crop`, not at harvest.
