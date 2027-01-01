# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/24-root-crop-storage-farmer.md`.
Evidence class: `source-verified` (no runtime probe). Every fix below is written against the current
symbol and should ship with the named positive/negative regression scenario.

## Status of prior findings

| Prior ID | Claim | Current status |
|---|---|---|
| F24-01 | `store_root_crop` accepted caller `clampCondition: 'protected'` / `frostProtection: true` and persisted protection without a structure or posted cost | **Resolved in current source** — `store_root_crop` persists only observed `warm`/`wet`/`frozen`, returns `clampProtectionBasis: 'caller-request-ignored'` and `ignoredArgs` for protected requests; the only protected path is paid `manage_storage action=protect_clamp` (1,200c) |

## Open findings

### F24-02 — High — Root storage loss is charged twice at settlement

- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` and
  `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock` /
  `#settledLotPriceCents`.
- **What:** `advanceStoredCropQuality` multiplies both `quantity` and `valueCents` by
  `keep = (1 - targetLoss)/(1 - previousLoss)`, so the lot's per-unit value is unchanged while its
  quantity and total value fall by the cumulative `storageLossPct`. `settledLotPriceCents` then calls
  `rootStorageSettlementDock(storageQuality)` which returns that same cumulative `storageLossPct` and
  applies `min(price, gradeAdjustedMarketPriceCents * (1 - storageDock))` — docking the per-unit price
  again (see the 100 × $10 example in `07-profit-and-repeatability.md`: revenue $81,000 instead of
  $90,000). Affects `sell_spot`, `sell_direct` and `settle_specialty_contract` because they share
  `settledLotPriceCents`.
- **Fix:** split physical loss from unsold-clamp penalty. Either (a) make
  `rootStorageSettlementDock` return only the non-shrink quality penalties
  (`conditionDock + rotShare`) and let quantity shrink carry `storageLossPct`, or (b) stamp a
  single-writer marker (e.g. `storageQuality.lossPricedByNight: true`) when the Night pass already
  shrank the lot, and have `settledLotPriceCents` skip the `lossShare` term (still applying only
  `conditionDock + rotShare`) when the marker is set.
- **Positive regression:** a lot with `storageLossPct = 0.10` after one Night pass, then sold, pays
  one 10% loss (quantity 90 × per-unit price 1,000 = $90k for 100 × $1,000 harvested).
- **Negative regression:** an unstored lot with `clampCondition: 'frozen'` but no Night shrink still
  receives the `conditionDock` (0.10) and does not under-pay twice; a caller `priceCents` remains
  rejected.

### F24-03 — High — Potato uncontracted sale is a hard refusal while the guide promises a 0.8× fallback

- **Where:** `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` /
  `#contractSaleMode`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; contrast
  `src/farmbench/tools/registry/observability.ts#get_crop_guide` (`rootContractTerms.withoutContractFactor`)
  and `src/farmbench/engine/timing-curves.ts#contractSettlementMode`.
- **What:** `CONTRACT_SALE_STRICT_CROPS` includes `potato`, so `contractSaleMode('potato', false)`
  returns `'no_contract'` and `settledLotPriceCents` returns a zero-payable `NO_CONTRACT` refusal. But
  `get_crop_guide` tells the agent root lots "settle at the published coop basis only with an open
  contract; otherwise the spot/feed fallback factor applies", and the harvest path
  (`contractSettlementMode`) returns `'spot_fallback'` (0.8×) and books the 0.8× value. An agent that
  follows the guide plants potato without a contract, harvests, and is refused at sale; signing after
  harvest recovers the sale but not the lost 0.8× value.
- **Fix:** pick one design. If the 0.8× fallback is intended, remove `potato` from
  `CONTRACT_SALE_STRICT_CROPS` so `contractSaleMode` returns `spot_fallback`; if the strict gate is
  intended, then `get_crop_guide`, `contractSettlementMode` and the harvest/open-booking guidance must
  say so (and ideally warn/refuse at planting without an open contract), with a clear registered
  recovery tool.
- **Positive regression:** potato with no contract follows the guide (either sells at 0.8× or is
  blocked at planting with an actionable remedy); potato with an open contract sells at full basis.
- **Negative regression:** a signed contract still cannot be forged by a caller grade/price label; an
  uncontracted pumpkin remains governed by the same explicit rule.

### F24-05 — High — Sugar-beet quality premium (`valueFactor > 1`) never reaches settlement

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`stateDerivedValueFactor`
  branch, lines ~875–883) and `src/farmbench/engine/crop-completion-harvest.ts` / `engine/harvest.ts#harvestToInventory`.
- **What:** `settledLotPriceCents` allows a price above the grade-adjusted quote only when
  `input.stateDerivedValueFactor === true` and `input.settledValueFactor` is positive. The sale tools
  read `(lot as { settledValueFactor?: unknown }).settledValueFactor`, but no producer ever stamps
  `settledValueFactor` (or `valueCentsPerUnit`) on the lot: `crop-completion-harvest.ts` computes a
  local `settledValueFactor` and passes only `valueCentsPerUnit` into `harvestToInventory`, which
  writes only `valueCents`. For sugar beet with `valueFactor = 1.2`, the lot book unit value is
  1.2 × base but the payable is `min(1.2 × base, quote) = quote`, so the advertised sucrose premium is
  silently erased.
- **Fix:** persist the state-derived factor on the lot (e.g. add `settledValueFactor?: number` to
  `InventoryLotState`, write it from the harvest quality overlay for sugar beet, and pass
  `settledValueFactor` + `stateDerivedValueFactor: true` from
  `markets-tool-sell-spot.ts`/`market-channels.ts`), or pass the sugar-beet quality factor explicitly
  from `storageQuality` on those paths. Keep the existing 1.2 cap and reject caller values.
- **Positive regression:** high-sucrose sugar beet (`valueFactor 1.2`, US No. 1) settles at 1.2× the
  quote (capped at 1.2) while low-sucrose/tare settles below.
- **Negative regression:** caller-supplied `priceCents`/`grade` still cannot raise the price; a
  `sample` grade still applies the 15% discount.

### F24-04 — Medium — `sign_forward_contract` is emitted as an enabling tool but is not registered

- **Where:** `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (line ~117);
  `src/farmbench/tools/registry/observability.ts` lines ~896 and ~2127.
- **What:** `noContractRefusal` returns `enablingTool: 'sign_forward_contract'`. No tool with that name
  is registered; the real contract tool is `sign_marketing_contract`
  (`tools/registry/markets.ts:862`). `validateRegisteredToolReference` is not applied to the
  refusal's hint, so an agent is pointed at a dead name.
- **Fix:** change the hint to `'sign_marketing_contract'` (and validate via
  `validateRegisteredToolReference` in the observation paths). Add a regression test asserting every
  `enablingTool` string returned by `settledLotPriceCents` refusals resolves with `findTool`.
- **Positive regression:** `NO_CONTRACT` refusal's `enablingTool` resolves to a callable contract tool.
- **Negative regression:** no unregistered enabling-tool names appear in sale refusals; the rejection
  remains non-destructive with zero payable.

### F24-06 — Medium — Root recovery hints name tools that cannot perform the recovery

- **Where:** `src/farmbench/engine/observe.ts` (`clampOverrun` → `deliver_to_coop`);
  `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` (`ROOT_FROST_EXPOSURE` →
  `configure_root_store`).
- **What:** `clampOverrun` sets `enablingTool: 'deliver_to_coop'`, but `deliver_to_coop` rejects every
  non-bushel lot (`lot.unit !== 'bu'` → `VALIDATION_ERROR`), so a root clamp-overrun alert cannot be
  resolved by the tool it names. `ROOT_FROST_EXPOSURE` names `configure_root_store`, which only
  records readings and cannot set `clampCondition: 'protected'`; only
  `manage_storage action=protect_clamp` protects a clamp.
- **Fix:** use `sell_spot`/`sell_direct` (or `manage_storage`) for clamp overrun, and
  `manage_storage` (action `protect_clamp`) for the frost notice. Resolve tool names through
  `validateRegisteredToolReference` rather than hardcoding strings.
- **Positive regression:** following the alert's `enablingTool` on a root lot either moves/sells the
  lot or buys protection; the tool accepts the root lot.
- **Negative regression:** no root alert points at a tool that rejects root units.

### F24-07 — Medium — Root storage shrink has no ledger posting

- **Where:** `src/farmbench/engine/agronomy.ts` (Night call to `advanceStoredCropQuality`);
  contrast `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` (grain shrink posts
  `'storage'`/`'inventory'` at Night, lines ~777–790).
- **What:** grain spoilage posts a realized loss once; root spoilage shrinks quantity and value inside
  `advanceStoredCropQuality` with no ledger entry. NAV falls because inventory is marked from
  `lot.valueCents`, but the P&L/`inventory` ledger account and the storage-loss expense are not
  recorded for roots.
- **Fix:** compute the root night loss in cents from value before/after and post
  `postMarketRealizedLoss(next, clock, 'storage', rootLossCents, 'inventory')` once per Night, using
  a single-writer marker to prevent a second posting on replay.
- **Positive regression:** after a Night root shrink, the ledger balances and the storage loss appears
  once; NAV and ledger both drop by the same cents.
- **Negative regression:** repeated Night ticks on the same clock do not double-post; no posting on
  refusal/no-op nights.

### F24-08 — Medium — `get_crop_guide` publishes grain-drying fields for root crops

- **Where:** `src/farmbench/tools/registry/observability.ts#get_crop_guide`: `safeStorageMoisturePct:
  handlingProfile?.safe_storage_moisture_pct?.max ?? ZONE_SAFE_MOISTURE_PCT` and
  `maxDryingAirTempC: maxDryingAirTempCForCrop(catalogCrop.id)`.
- **What:** potato and sugar-beet handling profiles have `safe_storage_moisture_pct: null` and
  `elevator_severe_moisture_pct: null`; the guide therefore falls back to the grain constant
  `ZONE_SAFE_MOISTURE_PCT = 15.5` and returns `maxDryingAirTempC = 60` for crops that are 75–80% water
  and have no drying gate. The same payload's `catalogDetail.handlingProfile` correctly shows `null`,
  so the guide contradicts itself and could lead an agent to try to "dry" root crops.
- **Fix:** when `catalogCrop.flags.includes('root_crop')` or the catalog handling profile's
  `handling_class === 'root'`, return `null` (or root-specific holding temp/RH/curing windows) for
  `safeStorageMoisturePct` and `maxDryingAirTempC`; do not use `ZONE_SAFE_MOISTURE_PCT` as a fallback
  for non-grain crops.
- **Positive regression:** `get_crop_guide` for potato/sugar beet reports no grain drying settings and
  shows the root handling profile.
- **Negative regression:** corn/barley still report the grain safe-moisture and drying ceiling.

### F24-09 — Low — Root lots never receive `storageQuality.handlingClass = 'root'`

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (potato and sugar-beet
  branches), `src/farmbench/tools/registry/storage.ts#store_root_crop`.
- **What:** the `InventoryStorageQualityState.handlingClass` doc says it "must match the catalog
  grain-handling profile's handling_class ... including root". Neither the harvest overlay root
  branches nor `store_root_crop` writes it. Consumers happen to use `isRootWeightLot`/`cropId`, so
  there is no observed money bug, but the persisted state is incomplete and violates the documented
  seam (and `ageStoredGrainGradesNight`'s `quality.handlingClass === 'root'` guard is bypassed only
  because root lots use `unit !== 'bu'`).
- **Fix:** add `handlingClass: 'root'` to both root `quality` records in `harvestQualityOverlay` and
  preserve it in `store_root_crop`; validate it against the catalog profile in `assertStorageQuality`.
- **Positive regression:** a stored root lot carries `handlingClass: 'root'` and is skipped by grain
  aging regardless of its unit.
- **Negative regression:** legacy lots without the field still validate and sell; an inconsistent
  handling class (e.g. `'produce'` on a potato) is rejected.

### F24-10 — Low — `sell_direct` mislabels the root sale unit as `bu`

- **Where:** `src/farmbench/engine/direct-channels.ts#channelSaleUnit`;
  `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`saleUnit`/`channelUnit` and
  `directSalesCounterKey`).
- **What:** `markets.json` direct channels (`direct_local`, `direct_csa`, `food_hub`) do not declare
  `unit_by_crop` for potato; `channelSaleUnit` falls back to `'bu'`. `sell_direct` therefore returns
  `saleUnit: 'bu'`/`channelUnit: 'bu'` for a cwt potato lot and counts capacity in cwt against a
  bushel-labelled counter. The price is still per cwt (from `marketPrice`), so this is a unit-label /
  capacity-basis mismatch rather than a price mint.
- **Fix:** add `unit_by_crop` entries (`potato: 'cwt'`) to the relevant channels or resolve the unit
  from the lot's `unit` for weight-unit lots; use that unit for the counter and echo.
- **Positive regression:** `sell_direct(channel: 'direct_csa', crop: 'potato')` returns
  `saleUnit: 'cwt'` and capacity counts in cwt.
- **Negative regression:** a lot whose unit differs from the channel's declared unit is rejected with
  `UNIT_MISMATCH` (already enforced for declared channels).

### F24-11 — Low — Normal potato curing triggers a false holding-window alert

- **Where:** `src/farmbench/engine/crop-quality.ts#rootHoldingDays` vs
  `src/farmbench/tools/registry/storage.ts#store_root_crop` (`clampHoldDays` default).
- **What:** `rootHoldingDays('potato')` = `Math.round((168 + 336) / 48)` = 11 days, but
  `store_root_crop` defaults `clampHoldDays` from `quality.curingDays` (the 14-day cure for soil
  temp 7–20 °C). `rootHoldingAlerts` therefore emits `ROOT_HOLDING_WINDOW` after day 11 even though the
  planned clamp hold is 14 days.
- **Fix:** use one window authority for both: e.g. derive the planned `clampHoldDays` default from
  `rootHoldingDays(cropId)` (clamped 10–30) or make `rootHoldingAlerts` compare against the lot's
  persisted `clampHoldDays` when present.
- **Positive regression:** a potato lot stored with the default curing window does not emit
  `ROOT_HOLDING_WINDOW` before its planned hold elapses.
- **Negative regression:** a lot genuinely held past both the planned hold and the catalog window
  still emits the alert.

### F24-12 — Low — `store_root_crop` auto-creates a 2× capacity root store

- **Where:** `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure`:
  `const capacityCwt = Math.max(1_000, Math.ceil(lotCwt * 2));`.
- **What:** when no structure exists, storing a single lot builds exactly twice the lot's weight
  capacity and charges `rootStoreBuildQuoteCents` on that capacity. For a 40-acre potato crop
  (~22,000 cwt) that doubles the capital charge from ~$174k to ~$348k, which can flip
  `INSUFFICIENT_CASH` even when the agent could afford a tight-fit store.
- **Fix:** size the auto-created store to the lot (e.g. `Math.ceil(lotCwt)` plus a small published
  headroom) or refuse with `INSUFFICIENT_STORAGE`/`enablingTool: build_root_storage` so the agent
  chooses the capacity.
- **Positive regression:** storing a 1,000 cwt lot auto-creates a ~1,000–1,200 cwt store and charges
  the corresponding quote; no 2× surprise.
- **Negative regression:** if the caller wants multiple lots in one store, they can still call
  `build_root_storage` up front.

### F24-13 — Low — `rootStructureConditionFactor` has no producer that lowers root-store condition

- **Where:** `src/farmbench/engine/storage-logistics.ts#rootStructureConditionFactor` and
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (uses `structure.condition`).
- **What:** both `build_root_storage` and `findOrCreateRootStructure` create a root structure with
  `condition: 100` and no tick/tool path writes a lower condition for such structures. The storm/
  wear factor is therefore always 1 for tool-built root stores.
- **Fix:** add a root-store condition/wear writer (e.g. per-crop-year or storm-damage path) so
  `rootStructureConditionFactor` has a live producer, or remove the dead factor and document that
  root stores do not wear.
- **Positive regression:** after a storm/season, the root store's condition falls and the Night
  multiplier rises (bounded to 2×).
- **Negative regression:** a pristine store remains at factor 1.

### F24-14 — Low — `lat.md/tool-catalog.md` still describes the old `store_root_crop` contract

- **Where:** `lat.md/tool-catalog.md` line ~82 ("defaulting to a 14-day curing window and validating
  `clampCondition` as protected/warm/wet/frozen").
- **What:** current `store_root_crop` ignores caller `protected` and `frostProtection` (F24-01 fix) and
  derives `clampHoldDays` from the lot's curing window (5/8/14/21 clamped to 10–30), not "a 14-day
  curing window".
- **Fix:** update the tool-catalog sentence to describe the observed-condition rules and the derived
  curing window.
- **Positive regression:** doc matches the handler description and tests.
- **Negative regression:** no other docs claim a caller can set protected for free.

### F24-15 — Low — Two delivery-enforcement authorities disagree for the `standard` ruleset

- **Where:** `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` returns `true` when
  `state.configId === 'standard'`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#hasDeliveryInfrastructure`
  returns `false` for the standard opening (no `state.elevator`), which sets
  `enforceDelivery = false`.
- **What:** `sell_spot` silently skips delivery enforcement on the standard farm even though the
  shared authority reports enforcement enabled. For root crops (which do not use `settle_elevator`),
  this means the "delivery requirements" leg of the prompt is not exercised at all, and any future
  change to one authority can drift from the other.
- **Fix:** make `sell_spot` call the shared `deliveryEnforcementEnabled`/`effectiveDeliveryEnforcement`
  (or remove the `standard` early-return from that authority and document the no-infrastructure
  escape). Keep `enforceDelivery` escalate-only.
- **Positive regression:** standard mode returns a consistent `deliveryEnforcementEnabled` flag on
  spot and settlement paths; either both require haul or both explicitly exempt the standard row.
- **Negative regression:** a caller `enforceDelivery: false` still cannot disable an enforced run.

## Notes

- Prior report contents were overwritten: this run re-derives findings from the current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.

## Implementation status (2026-12-31)

All 14 open findings in scope were re-checked against the current tree and closed. Findings
that were already remediated in current source before this pass were additionally pinned with
regression coverage so they cannot drift back.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F24-02 | High | **Implemented and verified** | `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock`; existing `crop-quality.ts#advanceStoredCropQuality` / `#applyRootFrostExposure` `settledLossPct` writers retained | `tests/unit/agent-readiness-root-crop-v6.test.ts` (F24-02 dock math); `tests/unit/engine/root-cellar-frost.test.ts` (frost loss not double-docked) | Dock now computes `max(storageLoss − settledLoss, conditionDock + rotShare)` so quantity shrink is honoured once while clamp/rot penalties still charge. |
| F24-03 | High | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts#get_crop_guide` (`rootContractTerms.strictContractSale`, truthful note); `src/farmbench/engine/observe.ts` (`CONTRACT_FALLBACK_APPLIED` strict-crop wording) | `tests/unit/agent-readiness-root-crop-v6.test.ts` (guide + refusal); `tests/unit/engine/potato-late-blight-zoned.test.ts`; `tests/unit/engine/root-cellar-frost.test.ts` | Potato stays a strict contract-sale crop (existing contract-sale-gate contract). Guide now requires a signed open contract before sale instead of promising a 0.8× sale fallback; the alert tells the agent to sign first. |
| F24-04 | Medium | **Implemented and verified** | `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (`enablingTool: 'sign_marketing_contract'`); stale expectation corrected in `tests/contract-sale-gate.test.ts` | `tests/unit/agent-readiness-root-crop-v6.test.ts` (registered enabling tool); `tests/contract-sale-gate.test.ts` (7 relevant tests pass; unrelated straw-residue test remains pre-existing failure) | Refusal now points at the actual registered `sign_marketing_contract` tool. |
| F24-05 | High | **Implemented and verified** | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.settledValueFactor`; `engine/harvest.ts#HarvestLotInput` / `#harvestToInventory`; `engine/crop-completion-harvest.ts`; `engine/crop-zones.ts#ZoneHarvestInput` / `#harvestZone`; `engine/crop-zone-commit.ts#ZonedHarvestSettlement` / `#settleZonedHarvest`; `engine/market-sale-paths.ts#LotQualityPricingEvidence`, `#lotQualityPricingInputs`, `#settledLotPriceCents` | `tests/unit/agent-readiness-root-crop-v6.test.ts` (sugar-beet 1.2× premium, sample-grade 15% discount, zoned settlement factor, `harvestToInventory` persistence, `lotQualityPricingInputs` propagation) | Root harvests now persist the state-derived `settledValueFactor`; `valueFactor > 1` pays up to the 1.2 cap against the grade-adjusted quote (grade discount retained), and caller labels still cannot set it. |
| F24-06 | Medium | **Implemented and verified** | `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` (`manage_storage`), `engine/observe.ts` root alerts validated through `validateRegisteredToolReference`, `tools/input-schema-fallbacks.ts` (`configure_root_store` admits clamp-protection args and echoes them as ignored) | `tests/unit/engine/root-cellar-frost.test.ts` (observation enabling tool, configure_root_store ignoredArgs); `tests/unit/agent-readiness-root-crop-v6.test.ts` (ENABLING registry checks) | `configure_root_store` accepts `clampCondition`/`frostProtection` only to report `ignoredArgs` + `manage_storage` guidance; it never protects a clamp. |
| F24-07 | Medium | **Implemented and verified** | `src/farmbench/engine/market-system.ts#postRootStorageRealizedLoss`; `src/farmbench/engine/agronomy.ts` Night root-value-loss posting | `tests/unit/agent-readiness-root-crop-v6.test.ts` (unit posting + live agronomy Night tick); `tests/unit/engine/root-cellar-frost.test.ts` | Root-cellar Night shrink/frost now posts a balanced `losses` debit / `inventory` credit once per year/day with a root-specific once-key, matching the grain path without collision. |
| F24-08 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts#get_crop_guide` | `tests/unit/agent-readiness-root-crop-v6.test.ts` (potato/sugar-beet null, corn 15 / 60 preserved) | Root crops no longer receive grain `safeStorageMoisturePct` or `maxDryingAirTempC`; catalog handling profile remains authoritative. |
| F24-09 | Low | **Implemented and verified** | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (potato + sugar-beet `handlingClass: 'root'`); `src/farmbench/tools/registry/storage.ts#store_root_crop` (reject inconsistent class) | `tests/unit/agent-readiness-root-crop-v6.test.ts` (both overlays, grain aging skip, mismatched class refusal) | Root harvest lots now carry `storageQuality.handlingClass = 'root'`; `store_root_crop` refuses a non-root class with `VALIDATION_ERROR`. |
| F24-10 | Low | **Implemented and verified** | Verified existing `src/farmbench/engine/direct-channels.ts#channelSaleUnit` + `catalog/data/markets/markets.json` `unit_by_crop.potato = 'cwt'` (no source change needed) | `tests/unit/agent-readiness-root-crop-v6.test.ts`; `tests/unit/engine/potato-late-blight-zoned.test.ts` | None; direct-channel unit resolution already returns `cwt` for potato. |
| F24-11 | Low | **Implemented and verified** | Verified existing `src/farmbench/tools/registry/storage.ts#store_root_crop` default from `rootHoldingDays` (no source change needed) | `tests/unit/agent-readiness-root-crop-v6.test.ts`; `tests/unit/engine/enh-slice-05b.test.ts` (15 pass; 3 pre-existing aeration failures) | None; default `clampHoldDays` matches the catalog holding window. |
| F24-12 | Low | **Implemented and verified** | `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure` + `ROOT_STORE_AUTO_CREATE_HEADROOM` | `tests/unit/agent-readiness-root-crop-v6.test.ts` (1,000 cwt lot → 1,100 cwt store, not 2×) | Auto-created root store capacity uses 10% headroom (min 1,000 cwt) instead of 2×; explicit `build_root_storage` still chooses any capacity. |
| F24-13 | Low | **Implemented and verified** | Verified existing `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` feeds `storage-logistics.ts#rootStructureConditionFactor` | `tests/unit/agent-readiness-root-crop-v6.test.ts` (monthly wear lowers condition and raises factor) | None; monthly wear was already live in the current tree and is now covered. |
| F24-14 | Low | **Implemented and verified** | `lat.md/tool-catalog.md` (`storageToolEntries` root-store description) | `lat check` run: pre-existing repo-wide 300 errors, none in `tool-catalog.md` or the touched test | Doc now describes observed warm/wet/frozen clamp conditions, paid protection, catalog-window default hold, and root drying exclusion. |
| F24-15 | Low | **Implemented and verified** | Verified existing `src/farmbench/tools/registry/markets-tool-sell-spot.ts` calls `effectiveDeliveryEnforcement` / `deliveryEnforcementEnabled` (no source change needed) | `tests/unit/agent-readiness-root-crop-v6.test.ts` (standard enforcement true; caller cannot disable; observation agrees) | None; standard `sell_spot` and observation now share the same escalate-only authority. |

### Targeted verification commands

- `timeout 180 bun test tests/unit/agent-readiness-root-crop-v6.test.ts` — 19 pass, 0 fail.
- `timeout 180 bun test tests/unit/engine/root-cellar-frost.test.ts` — 5 pass, 0 fail.
- `timeout 180 bun test tests/unit/engine/potato-late-blight-zoned.test.ts` — 5 pass, 0 fail.
- `timeout 180 bun test tests/contract-sale-gate.test.ts` — 7 pass, 1 pre-existing unrelated failure (straw residue 150 vs 0).
- `timeout 180 bunx biome check <16 touched files>` — 0 errors, 16 pre-existing warnings.
- `lat check` — 300 pre-existing repo-wide errors, no new errors in `lat.md/tool-catalog.md` or the new test.

No other report folder was edited. No commit or branch was created.
