# Findings and fixes — root-crop storage specialist

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Every finding below is **source-verified** against the current tree. Prior-report claims are treated as historical leads only.

Severity rubric: Critical (core-loop blocker / state corruption / harness crash / money mint) · High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · Medium (partial mechanic, hidden state, material agent friction) · Low (localized schema/document/helper drift).

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F24-02 |
| Medium | 9 | F24-03 … F24-10, F24-17 |
| Low | 9 | F24-11 … F24-16, F24-18 … F24-20 |

## Resolved since prior audit

### F24-01 (High, historical) — free `protected` clamp via `store_root_crop`: **RESOLVED in current source**

- **Prior claim (historical, from prompt notes):** `store_root_crop` accepts caller `clampCondition`/`frostProtection` and persists `protected` without a real structure or posted protection cost. Prompt notes also stated "Resolved since audit: none — every prior root-storage finding still reproduces"; the current source contradicts that.
- **Current source-verified state:** `src/farmbench/tools/registry/storage.ts:2860-2868` computes `clampProtectionRequested` from `frostProtection === true || clampCondition === 'protected'`, but `observedClampCondition` is set only for `warm`/`wet`/`frozen` (`:2863-2868`). The persisted patch at `:3064-3066` writes `clampCondition` **only** when `observedClampCondition !== undefined`; `protected` is never written. `ignoredArgs` echoes `frostProtection` and `clampCondition:'protected'` (`:2932-2935, 3099-3101`), and `clampProtectionBasis` is `'paid'` only when `quality.clampCondition === 'protected'` from the paid path (`:2925-2931`). The only writer of `protected` is `protectClampPaid` (`PROTECT_CLAMP_COST_CENTS = 1_200`, `:272, 281-376`) → `protectClampLot` (`crop-quality.ts:2557-2582`), which checks cash and posts a balanced `storage`/`cash` ledger entry. Structure creation is also funded: `findOrCreateRootStructure` (`:452-562`) calls `rootStoreBuildQuoteCents` and `fundRootStore`, with insufficient-cash/no-operator rejection and no free structure. **No money-mint path reproduces.**
- **Residual, non-exploitable behavior:** caller-declared `warm`/`wet`/`frozen` and `clampHoldDays` are still persisted without cost (`:3064-3067`), but they increase Night loss (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER:269-276`), so they self-harm rather than mint value. Tracked separately as F24-05 (`clampHoldDays` inert) and noted in F24-02 (schema surface).
- **Regression (keep resolved):** positive — `protect_clamp` on an unprotected lot debits 1,200c and sets `clampCondition:'protected'`; negative — `store_root_crop` with `frostProtection:true` or `clampCondition:'protected'` returns `ignoredArgs` and never writes `protected`.

---

## High

### F24-02 — `store_root_crop` provider schema omits every root storage-quality argument; dispatcher rejects them

- **Where:** `src/farmbench/tools/input-schema-fallbacks.json` `tools['store_root_crop']` (generic id list only); `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:297-320` / `#fallbackArgKeysFor:1401-1420`; `tools/registry.ts#fallbackInputSchema:434-465`, `#mutationToolArgKeys:392-413`, `#validationSchemaFor:259-279`, `#VALIDATION_ARG_KEYS:638-649`; `runner/tool-validation.ts#validateToolArgs:290-316`; handler reads at `tools/registry/storage.ts:2807-2808, 2810, 2845, 2860, 2939`.
- **Why:** `clampCondition`, `clampHoldDays`, `frostProtection` and `ventilationOn` appear nowhere in `input-schema-fallbacks.json`/`.ts` nor in `ALL_TOOL_ARG_KEYS`, so (a) the generated provider `inputSchema` omits them, and (b) the closed dispatch schema (`additionalProperties:false`, `registry.ts:269`) rejects a call carrying them at `validateToolArgs:306-316` before the handler runs. The tool description (`storage.ts:2802`) advertises all four. `temperatureC`/`relativeHumidityPct` do pass (present in `raw.all`), so the gap is partial but blocks the planned hold, observed clamp regime and ventilation controls. The handler's careful validation (`:2823-2962`) is live only for direct `invoke` callers that bypass the dispatcher. This is an advertised capability that is dead on the public agent path.
- **Fix:** add a per-tool handler-arg map for `store_root_crop` in `src/farmbench/tools/input-schema-fallbacks.ts` (e.g. a `ROOT_STORAGE_HANDLER_ARG_KEYS` entry merged into `HANDLER_ARG_KEY_MAPS:282-294` and `ALL_TOOL_ARG_KEYS:1168-1191`) declaring `clampCondition`, `clampHoldDays`, `ventilationOn`, `temperatureC`, `relativeHumidityPct` as honoured and `frostProtection`/`clampCondition:'protected'` as echoed; or give `storage.ts#storageToolEntries` a hand-written `inputSchema` plus `validationInputSchema` for `store_root_crop` so `additionalProperties:false` admits them. Keep `frostProtection` and `protected` classified as ignored/echoed (never free `protected`).
- **Positive regression:** a dispatcher `store_root_crop` call with `{clampCondition:'warm', clampHoldDays:14, ventilationOn:false}` validates and the handler persists all three onto `storageQuality`.
- **Negative regression:** a dispatcher call with `frostProtection:true` or `clampCondition:'protected'` either validates and returns `ignoredArgs` with no `protected` written, or is rejected with `unsupportedArgs` — never results in free protection; an out-of-band `clampHoldDays:9` returns `INVALID_CLAMP_HOLD_DAYS` with state unchanged.

---

## Medium

### F24-03 — `t` is a metric tonne in root capacity but a US short ton in residue accounting

- **Where:** `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt:141-145` (`t × 22.046226` cwt = 1,000 kg) vs `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest:549-550` (else-branch `harvestedYieldPerAcre × 907.18474` kg for any non-`bu`/`lb`/`cwt` unit). Sugar beet is `t` (`catalog/data/crops/sugar_beet.json:59-67`).
- **Why:** the same `t` lot is 22.046 cwt in root-store capacity/pricing but 907.18 kg in harvest-residue/nutrient export. It does not corrupt lot quantity or sale cash, but it misprices residue-derived soil/straw effects for sugar beet — a partial mechanic and unit inconsistency.
- **Fix:** in `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest`, add explicit branches: `if (yieldUnit === 't') harvestedKgHa = harvestedYieldPerAcre * 1000 * 2.47105;` and `else if (yieldUnit === 'short_ton') harvestedKgHa = harvestedYieldPerAcre * 907.18474 * 2.47105;`, keeping `cwt`/`bu`/`lb` as today.
- **Positive regression:** 1 t of beet → 22.046226 cwt capacity and 1,000 kg residue basis. **Negative regression:** 1 short_ton → 20 cwt and 907.18474 kg basis; no `NaN`/unit drift in either path.

### F24-04 — Three divergent potato bruise authorities; stone/digger inputs dropped at the live harvest call

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:899-919` computes `overlayBruisePct` from `stoneStatePct`/`diggerTypeId`; `src/farmbench/engine/crop-completion-harvest.ts:886-900` calls the overlay **without** either key; `src/farmbench/engine/harvest.ts#harvestToInventory:865-879` independently computes `handlingBruise` (also without those keys → constant 2); `crop-completion-harvest.ts:1265-1274` computes a third `bruisePct` from rock/delay feeding `bruiseGrade → combinedGrade → worstGrade` (`:1293-1306, 1446-1464`). Stone is separately priced via `stoneDockage` (`:911-916`), so the overlay's bruise ceiling is effectively dead for potato.
- **Why:** three authorities can disagree; the advertised non-scoped-digger/stone bruise ceiling in `harvestQualityOverlay` is unreachable from the live harvest path, so a materially damaging handling choice cannot downgrade grade through that route.
- **Fix:** make one persisted bruise authority — pass `stoneStatePct: field.stoneLoad` and `diggerTypeId: harvestMachine?.equipmentId` into `harvestQualityOverlay` at `crop-completion-harvest.ts:886-900` and into `harvestToInventory` at `harvest.ts:865-879`, and have the third bruise computation (`crop-completion-harvest.ts:1265-1274`) consume the same resolved value rather than recomputing it.
- **Positive regression:** stony field + non-potato digger → `bruisePct ≥ 25` and grade `sample`. **Negative regression:** clean field + scoped potato digger → `bruisePct = 2`, grade remains `US No. 1`/`US No. 2` (no false downgrade); no double-charge of stone dockage.

### F24-05 — `clampHoldDays` is persisted but has no economic or alert consumer

- **Where:** written at `src/farmbench/tools/registry/storage.ts:3067` (validated `:2939-2962`), declared `src/farmbench/engine/state/storage-state.ts:236`, observed at `observe.ts:494-496`. Grep of `src/` finds no Night/settlement/alert read of `clampHoldDays`. Tool description (`:2802`) says it "sets the planned hold".
- **Why:** the agent can set a planned 10-30 day hold, but Night decay uses `elapsed` from `storedDay` (`crop-quality.ts:1373-1375`), so the hold changes nothing observable or economic — hidden state and material friction.
- **Fix:** either price it in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (e.g. an overrun haircut/alert when `elapsed > clampHoldDays`, bounded and single-shot via a persisted ordinal) and expose the projected overrun in `observe-views-slices.ts`, or remove the "planned hold" claim from `storage.ts:2802` and stop persisting the field at `:3067`. Note the default clamps a 5/8-day potato cure into 10 days (`:2945`), so the "defaulting to the lot curing window" wording is also inaccurate.
- **Positive regression:** store with `clampHoldDays:10`, advance >10 Night days → a bounded overrun loss/alert appears once. **Negative regression:** store with `clampHoldDays:30`, advance ≤30 days → no penalty; repeated Night ticks do not double-apply.

### F24-06 — Sale redirect advertises `sell_direct` for sugar beet although no direct channel accepts it

- **Where:** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor:39-52` extends `rootAwareSaleRedirect(...)` with `'sell_direct'`; `src/farmbench/engine/application-constraints.ts#rootAwareSaleRedirect:1939-1944`; catalog `catalog/data/markets/markets.json` lists `potato` in `direct_local`/`direct_csa`/`food_hub` but `sugar_beet` only in `spot_elevator` (elevator) and `coop_contract`; `sell_direct` channel gate at `tools/registry/market-channels.ts:526-555` rejects crops not in `channel.crop_ids`.
- **Why:** a `sell_product` redirect on a sugar-beet `t` lot names `sell_direct`, but every direct channel rejects the crop, so the suggested recovery path is a dead end. Materially misleading agent guidance.
- **Fix:** in `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, make the redirect channel-aware: filter candidate direct channels by `channel.crop_ids.includes(product)` and `channelSaleUnit`; for `sugar_beet` return `['sell_spot']` plus the contract tool (e.g. `sign_marketing_contract`) instead of `sell_direct`.
- **Positive regression:** `sell_product` on a potato `cwt` lot redirects to `sell_direct` with a channel that accepts potato. **Negative regression:** `sell_product` on a sugar-beet `t` lot never suggests an outlet that rejects the crop.

### F24-07 — Root storage-quality fields are not forwarded into `settledLotPriceCents`

- **Where:** `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs:185-232` and `SettledLotPricingInput:407-451` omit `storageQuality` (`clampCondition`, `cellarRotPct`, `storageLossPct`, `sugarContentPct`, `tarePct`); settlement relies entirely on the Night sweep having rewritten `lot.grade`/`lot.valueCents` (`crop-quality.ts:1579-1617`).
- **Why:** sale prices persisted truth indirectly; if a lot is sold before a Night decay pass consumes its recorded rot/clamp state, the outlet cannot see it. Partial mechanic — not a money mint (Night is the single decay writer), but the persisted state is not fully consumed at settlement.
- **Fix:** add bounded root quality fields to `SettledLotPricingInput` and forward them from `lot.storageQuality` in `lotQualityPricingInputs`; in `settledLotPriceCents`, apply a bounded clamp/rot dock (and a protected-cool floor) that cannot stack on top of the Night-rewritten `valueCents` (use `min`/cap so no double haircut).
- **Positive regression:** a warm/wet clamp potato lot with high `cellarRotPct` prices below a protected US No. 1 lot at sale time. **Negative regression:** a protected 4-10 °C / 90-95% RH lot keeps its grade and full price; two decay paths cannot compound the same loss.

### F24-08 — No engine-level idempotency key on crop-sale settlement

- **Where:** `src/farmbench/engine/markets.ts#sellSpotLot:1088-1093` passes no `onceKey` to `postLedgerEntry`; tool-layer friction/queue postings `markets-tool-sell-spot.ts:800-816, 831-847` likewise; dispatcher dedup map cleared at phase transition (`runner/dispatcher.ts:826`).
- **Why:** a replay across a phase boundary against a lot that still has quantity could post a second `crop_sales` credit/friction charge. Today double-sale is prevented only by quantity consumption, not by an explicit settlement key.
- **Fix:** pass a state-derived once key (e.g. `${lotId}:${clock.yearIndex}:${clock.day}:${clock.ticks}`) to `postLedgerEntry` in `sellSpotLot`, and mirror it for friction/queue postings in `sellSpotToolEntries`.
- **Positive regression:** two identical calls in one evening/phase/day produce one ledger posting and one cash movement. **Negative regression:** the same call replayed after a phase boundary on a still-stocked lot cannot post a second `crop_sales` credit or double-charge friction.

### F24-09 — Duplicated PHI authority: `harvestAllowed` is not the harvest-completion gate

- **Where:** `src/farmbench/engine/application-constraints.ts#harvestAllowed:312-319` (compares `harvestDay >= applicationDay + phiDays`); `src/farmbench/engine/crop-completion-harvest.ts:861-885` recomputes PHI with its own absolute-ordinal loop; `tools/work-order-label-checks.ts:141-157` calls the label check without `harvestDay`, so the spray-time PHI branch never fires.
- **Why:** two implementations of the same rule can drift; the exported helper is effectively dead at the effective gate. Compliance/grade consequence (`phiViolated → 'sample'`, `:1446`) rests on a private loop rather than the published authority.
- **Fix:** make `application-constraints.ts#harvestAllowed` the single authority (extend it to accept absolute ordinals if needed) and call it from `crop-completion-harvest.ts:861-885`; pass `harvestDay` from `work-order-label-checks.ts:141-157`.
- **Positive regression:** spray day 100, PHI 7, harvest day 105 → `phiViolated` true and lot grade `sample`. **Negative regression:** harvest day 108 → no PHI downgrade; a protected late blight spray plan still clears.

### F24-10 — Potato outlet refusal matrix is advisory-only at specialty settlement

- **Where:** `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS:2413-2429` documents sample-grade refusal at `processor`/`food_hub`/`direct_csa`; `src/farmbench/tools/registry/markets-specialty.ts:1590-1597` computes `potatoGradeAdvisory` for result data only, then calls `postSpecialtySettlement` (`:1598+`) without it.
- **Why:** the advertised food-safety/grade refusal is not enforced at that outlet, so a sample-grade potato lot can pay at a processor/food-hub specialty channel. Material compliance/consumer-trust gap for a root-crop persona.
- **Fix:** feed `potatoOutletGradeDecision(outletId, grade)` into the refusal/sample gate used by `postSpecialtySettlement` (or into `market-sale-paths.ts#saleRefusalFor`), not just the result payload; keep the advisory field for observability.
- **Positive regression:** processor outlet + `sample` grade → refusal / zero payable with an enabling tool. **Negative regression:** food hub + `US No. 2` → pays at the published `GRADE_DISCOUNTS` haircut.

---

## Low

### F24-11 — `sell_spot` description promises an elevator quote for bushel-denominated lots only

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-133` ("Sell at the engine-controlled elevator spot quote"), vs root handling at `:451-502` (`elevatorLot=false` for `cwt`/`t`) and grain moisture/drying/shrink skipped.
- **Why:** the settlement is numerically correct (catalog 1,200¢/cwt, 4,800¢/t) but the description misleads an agent about which fees apply.
- **Fix:** in `markets-tool-sell-spot.ts:132-133`, state that non-bushel root/weight lots settle at the catalog per-unit quote with `dryingFee=0` and no scale shrink; optionally add a root-specific `marketQuoteUnit` code at `:140-153`.
- **Positive regression:** cwt potato lot returns `marketQuoteUnit:'cwt'`, `dryingFeeCents:0`. **Negative regression:** a `bu` grain lot still receives elevator moisture/drying/shrink gates.

### F24-12 — Root Night shrink and frost loss lack an explicit safe-integer guard

- **Where:** `src/farmbench/engine/crop-quality.ts:1615-1616` (`Math.round(lot.quantity*keep)`, `Math.round(lot.valueCents*keep*qualityKeep)`) and `:520-521` (frost); contrast `storage-logistics.ts#grainQualityDecayBu:1008-1014` and `binMixingSpoilageLoss:1238-1242` which throw on non-safe-integer results.
- **Why:** safe-integer inputs stay integral, but there is no defensive bound if an engineered quantity/`keep` pair reaches the path.
- **Fix:** wrap both rounded values in `Number.isSafeInteger` checks in `advanceStoredCropQuality` and `applyRootFrostExposure`, throwing a bounded `RangeError` on violation, mirroring the grain path.
- **Positive regression:** ordinary root decay returns safe-integer quantity/value. **Negative regression:** an extreme engineered input throws instead of persisting an unsafe number.

### F24-13 — Root storage state is missing from the storage read surfaces

- **Where:** `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout:151-247` filters `capacityUnit === 'bu'` at `:205` (no root row); `tools/registry/observability.ts#getStorageStatus:303-341` root rows omit `clampCondition`/`frostProtected`/sugar/tare; `engine/observe.ts#StorageObservation:1889-1915` interface omits `clampCondition`/`frostProtected`/`clampHoldDays` that `observe-views-slices.ts#grainStorageView:219-221` emits; no projected frost-loss figure (`crop-quality.ts:474-480` is Night-only).
- **Why:** capacity is enforced at `storage.ts:3031` but not disclosed on the intake-rule readout, and clamp protection/status requires joining two readouts. Material but localized agent friction.
- **Fix:** add a `rootStore` section to `storageIntakeRuleReadout` using `isRootWeightUnit`/`rootOccupancyCwt`; add clamp/sugar/tare/projected-frost fields to the `get_storage_status` root rows and to `StorageObservation` (and `_elysia/app/src/protocol.ts:1579,1651-1652`).
- **Positive regression:** a full `ROOT-STORAGE` shows `atCapacity:true` with `enablingTool:'build_root_storage'`; a protected lot shows `clampCondition:'protected'` and `frostProtected:true`. **Negative regression:** a grain-only farm shows no rootStore row; an unprotected lot shows a projected frost loss from the forecast `tMinC`, a protected lot shows 0.

### F24-14 — `ware_potato` specialty terms declare no unit though the premium is per cwt

- **Where:** `src/farmbench/engine/specialty-contracts.ts:943-969` (`premiumCentsPerBu:25` documented as applied per cwt on the 1,200¢/cwt base) and `specialtyProgrammeUnit:1058-1066`; the unit gate at `tools/registry/markets-specialty.ts:1091-1118` applies only to florist programmes.
- **Why:** `bu` metadata on a cwt programme can mislead the agent and leaves the unit gate vacuous for roots.
- **Fix:** add `unit: 'cwt'` to the `ware_potato` terms at `specialty-contracts.ts:943-969` and generalize the unit gate at `markets-specialty.ts:1091-1118` to all programmes with a declared unit.
- **Positive regression:** a cwt potato lot under `ware_potato` settles with 25¢/cwt and publishes `unit:'cwt'`. **Negative regression:** a `bu` potato lot under `ware_potato` is refused with `UNIT_MISMATCH`.

### F24-15 — No-catalog fallback underprices sugar beet by 8×

- **Where:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES:400-404` sets `sugar_beet.basePriceCents = 600`; catalog `catalog/data/crops/sugar_beet.json:64-67` is 4,800¢/t.
- **Why:** a no-catalog run (or a fallback path in `spotQuoteForLot`, `markets.ts:843-928`) quotes 600 for a `t`-denominated lot, materially understating proceeds.
- **Fix:** align `DEFAULT_PRICE_PROFILES.sugar_beet.basePriceCents` to the catalog 4,800¢/t, or tag it explicitly provisional with a per-unit caveat and a calibration source.
- **Positive regression:** catalog run quotes 4,800¢/t. **Negative regression:** the no-catalog fallback never produces a 600¢ quote for a `t` lot.

### F24-16 — Latent rollback leak on post-auto-create rejection; `clampHoldDays` invariant missing

- **Where:** `src/farmbench/tools/registry/storage.ts:2996, 3013, 3033` return `workingState` (which can contain the auto-created structure and cash debit from `:550-561`) on post-resolution rejection codes; currently unreachable because auto-created capacity is `max(1000, ceil(lotCwt*2))` (`:484-485`). `clampHoldDays` is not validated in `invariants-sensing-marketing-water.ts#assertStorageQuality:174-212` even though the tool enforces 10-30 at `storage.ts:2939-2962`.
- **Why:** a future added post-resolution check would leak a structure/cash debit on rejection; a forged save could carry an out-of-band hold past the invariant boundary.
- **Fix:** commit `findOrCreateRootStructure` only after all post-resolution checks (or return the original `state` on those three branches); add `clampHoldDays !== undefined && (!Number.isSafeInteger(...) || <10 || >30)` to `assertStorageQuality`.
- **Positive regression:** a successful store still posts the build cost once and persists the structure; `clampHoldDays:20` passes invariants. **Negative regression:** any post-resolution rejection leaves `structures` and `cashCents` byte-identical to input state; `clampHoldDays:31` is rejected by the invariant.

## Medium (additional)

### F24-17 — `sell_spot` ignores the `crop_id`/`cropId` alias exposed in its schema

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:137` `const crop = stringArg(input, 'crop')`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:277` maps `crop_id → cropId`, which the handler never reads. `crop_id` is present in `input-schema-fallbacks.json#tools.sell_spot`, so it is provider-visible.
- **Why:** an agent that uses the schema-exposed alias `crop_id` gets an empty crop → no quote → `INVALID_SALE 'no current spot quote is available'` (`:280-285`), i.e. an advertised, validated argument silently fails. Material agent friction.
- **Fix:** at `markets-tool-sell-spot.ts:137`, use `const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id');` (the same pattern as `order_input`/`plant_field`).
- **Positive regression:** `sell_spot{crop_id:'sugar_beet', lotId:'L-sb-1', qty:2}` settles at the engine quote in `t` units. **Negative regression:** `sell_spot{crop_id:'no_such_crop'}` → `INVALID_SALE`/`UNKNOWN_ID` with no ledger/cash change.

## Low (additional)

### F24-18 — `sell_spot` `crop` is not a declared required argument at the boundary

- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:490-608` has no `sell_spot` entry; `validateToolArgs` therefore admits an empty call, which fails late as domain `INVALID_SALE` (`markets-tool-sell-spot.ts:280-285`).
- **Why:** the rejection is a generic domain error rather than a named `VALIDATION_ERROR` with `/crop`, slowing recovery.
- **Fix:** add `sell_spot: [['crop','cropId','crop_id']]` to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`, ensuring the alias-expanded schema exposes the alternatives.
- **Positive regression:** `sell_spot{crop:'potato', lotId:…}` → OK. **Negative regression:** `sell_spot{}` → `VALIDATION_ERROR` at `/crop`, state unchanged.

### F24-19 — `configure_root_store` holding-temperature/humidity aliases are not expressible

- **Where:** `src/farmbench/tools/registry/storage.ts:3272-3281` reads `temperatureC` with `holdingTempC` fallback and `relativeHumidityPct` with `humidityPct` fallback; `holdingTempC`/`holdingRhPct` are absent from `raw.all`/validation keys, and `humidityPct` is never the primary key here.
- **Why:** the documented alias spelling cannot reach the handler through the public schema; the agent must discover the alternate key.
- **Fix:** add `holdingTempC → temperatureC` and `holdingRhPct → relativeHumidityPct` to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:270-347`, or declare them as extras for `configure_root_store` via `schemaWithExtraArgs`.
- **Positive regression:** `configure_root_store{lotId:L, holdingTempC:7, holdingRhPct:93}` updates persisted holding readings. **Negative regression:** `holdingTempC:99` → `VALIDATION_ERROR`, lot unchanged.

### F24-20 — 3-year root rotation interval is not disclosed by `get_crop_guide`

- **Where:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1680-1682` (potato/sugar beet 3 years) and `src/farmbench/tools/registry-work-order-planting.ts#collectPlantingWarnings:367-384` (warning only); `src/farmbench/tools/registry/observability.ts#get_crop_guide:1674-1859` discloses dry-bean/Sclerotinia note (`:1857-1860`) but not the root 3-year interval.
- **Why:** an agent planning back-to-back potato years cannot see the interval or its 0.96 root-repeat quality factor from the orientation tool; the mechanic is "priced free will" by design, so the gap is disclosure rather than a hard block.
- **Fix:** add a `rootCropRotation` line to the `get_crop_guide` bulletin at `observability.ts:1844-1856`, sourced from `ROTATION_INTERVAL_YEARS` and `refinedRotationQualityFactor`, with the enabling tool `plant_field`.
- **Positive regression:** `get_crop_guide` for potato reports `rotationIntervalYears:3` and the repeat penalty. **Negative regression:** a crop with no published interval reports no fabricated value.

## Finding-to-stage map

| Finding | Stage(s) |
|---|---|
| F24-02 | 5 |
| F24-03, F24-04, F24-09, F24-10 | 4 |
| F24-05, F24-11, F24-12, F24-13, F24-16, F24-19 | 5 |
| F24-06, F24-07, F24-08, F24-11, F24-14, F24-15, F24-17, F24-18 | 6 |
| F24-05, F24-08, F24-13 | 7 |
| F24-20 | 1, 2 |
