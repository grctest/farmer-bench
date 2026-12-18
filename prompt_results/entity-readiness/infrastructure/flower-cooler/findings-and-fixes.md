# Findings and fixes — The flower cooler (`flower_cooler`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** from current `src/`; none was runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FC3-COOLER-CODES-UNREGISTERED | Critical | Open | `COOLER_FULL` / `COOLING_REQUIRED` are unregistered result codes; dispatcher converts cooler refusals into `HARNESS_ERROR` |
| FC3-UNHELD-BUNCH-SALE | High | Open | Florist sale paths settle unstored bunches; the direct sale gate only checks that some cooler exists |
| FC3-FAILED-COOLER-NO-DECAY | High | Open | Nightly bunch decay ignores the linked asset's `failed` flag and never calls `failedStorageSpoilageFactor` |
| FC3-COLD-STORE-FLAG-DEAD | High | Open | `coldStore` is never set on the cooler, so cold-store flood damage/protection factors are dead |
| FC3-HOLD-FLOWERS-ALIAS | High | Open | Advertised `hold_flowers` enabling hint resolves to `hold_produce`, which rejects flower lots |
| FC3-NAV-DOUBLE-COUNT | High | Open | `computeNav` prices the same cooler twice in `structures` (resale basis + registration basis) |
| FC3-STALE-ASSET-AFTER-SALE | High | Open | `sell_structure` removes the structure but leaves its linked infrastructure asset in NAV |
| FC3-FIXED-SETPOINTS | Medium | Open | Holding temperature/RH are engine-fixed with no agent correction action |
| FC3-COST-ALWAYS | Medium | Open | Operating cost posts for an empty or failed cooler |
| FC3-NO-PARTIAL-FILL | Medium | Open | An over-capacity lot is refused wholesale; no partial acceptance and no split tool |
| FC3-OBSERVATION-GAP | Medium | Open | `buildObservation` has no consolidated cooler readout (load, setpoints, nights held, spoilage risk, condition, next tool) |
| FC3-HINT-OVERRIDE | Medium | Open | `holdFlowers` overwrites the gate's `build_structure`/`repair_structure` enabling hint with `hold_flowers` |
| FC3-TEMPLATE-DEAD | Low | Open | `flowerCoolerStructureTemplate` has no live caller; build duplicates its shape inline |
| FC3-INVARIANT-GAP | Low | Open | Structure-level `bunchCapacity`/`holdingTempC`/`holdingRhPct` are not validated by the invariant hub |
| FC3-BUILD-NO-PLACEMENT | Low | Open | Cooler build has no field placement / `infrastructureBlocksField` siting gate |

## Critical

### FC3-COOLER-CODES-UNREGISTERED — cooler rejection codes are not registered

**Claim.** `holdFlowers`, `flowerCoolerCapacityGate`, `market-channels.ts#sell_direct` and `crop-completion.ts` emit `COOLER_FULL` and `COOLING_REQUIRED` (`infrastructure-assets.ts#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`). Neither literal is in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`, `DOMAIN_REJECTION_CODES`, the canonical error union, or `src/farmbench/core/errors.ts#ERROR_CODES`. `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line ~1575) rejects any result whose code fails `isKnownToolCode`, pushes a harness error via `pushHarnessError`, and returns `HARNESS_ERROR` with `harness: true`. A legitimate over-capacity or no-cooler refusal is therefore converted into an attempt-level harness fault, and `toolStatusForCode` cannot classify it as `rejected`.

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts#COOLER_FULL_CODE,#COOLING_REQUIRED_CODE`; `src/farmbench/tools/registry/storage.ts#holdFlowers` (lines ~1793–1806); `src/farmbench/tools/registry/market-channels.ts` (line ~804); `src/farmbench/tools/tool-codes.ts` (grep `COOLER_FULL|COOLING_REQUIRED` → no match; only `COOLER_FAILURE`, `COOLER_UNAVAILABLE`); `src/farmbench/runner/dispatcher.ts` line ~1575.

**Fix.** In `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` add `'COOLER_FULL'` and `'COOLING_REQUIRED'`; add both to `DOMAIN_REJECTION_CODES` so `toolStatusForCode` yields `rejected` and `classifyToolError` keeps `harness: false`. (Do not redirect to `COOLER_FAILURE`/`COOLER_UNAVAILABLE` — those are different literals and would erase the specific reason.)

**Regression scenarios.**
- Positive: with a full cooler, `manage_storage action=hold_flowers` returns `code: 'COOLER_FULL'`, status `rejected`, `harness: false`, and `session.harnessErrors` stays empty.
- Negative: with no cooler, `sell_direct` on a flower lot returns `COOLING_REQUIRED` with `enablingTool: 'build_structure'`, status `rejected`, and no harness fault is recorded.

## High

### FC3-UNHELD-BUNCH-SALE — warm, unstored bunches can be sold

**Claim.** `settleFloristDemand` (`flower-enterprise.ts#settleFloristDemand`, exposed by `tools/registry/diversification.ts#settle_florist_demand`) filters lots only by product, unit and positive quantity, resolves grade with `persistedFlowerSaleGrade`, and has **no** cooler gate. `tools/registry/market-channels.ts#sell_direct` (line ~799) calls `flowerCoolingGate(state)` with no `structureId`, so it checks only that *some* serviceable cooler exists, not that the lot was held in it. `flowerLotHoldingFailed` returns `false` for a lot with no `storageStructureId`, so an unstored lot keeps its harvest grade. A farmer who never builds a cooler can sell fresh bunches at florist-a through `settle_florist_demand`, and one who builds a cooler can sell unstored bunches through `sell_direct`.

**Evidence.** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (lines ~511–539) and `#flowerLotHoldingFailed`; `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` (lines ~600–637); `src/farmbench/tools/registry/market-channels.ts` (line ~799–814).

**Fix.** In `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, reject a lot whose `storageStructureId` is absent or does not resolve to a serviceable bunch-capacity cooler (`flowerCoolingGate(state, lot.storageStructureId).ok === true`); emit `COOLING_REQUIRED` with `enablingTool: 'manage_storage action=hold_flowers'`. In `src/farmbench/tools/registry/market-channels.ts#sell_direct`, replace `flowerCoolingGate(state)` with `flowerCoolingGate(state, lot.storageStructureId)` plus a check that the lot's structure is a flower cooler, before grade acceptance.

**Regression scenarios.**
- Positive: a cut lot held in a serviceable cooler settles at its persisted florist grade through both outlets.
- Negative: an unheld lot, or a lot stamped to a failed cooler, is refused with `COOLING_REQUIRED` and no cash/inventory movement even when another serviceable cooler exists.

### FC3-FAILED-COOLER-NO-DECAY — failed cooler does not accelerate held-bunch decay

**Claim.** `advanceStoredCropQuality` (`crop-quality.ts#advanceStoredCropQuality`, lines ~1296–1332) sets `holdingMode` from `linkedCooler.condition > STRUCTURE_FAILED_CONDITION_PCT` and passes `spoilageFactor: flowerCoolerSpoilageFactor(linkedCooler)`, which reads **only** `structure.condition`. `failedStorageSpoilageFactor(state, structureId)` is never called for flower lots (its live consumers are `store_grain` and the grain Night shrink in `market-system.ts`); `flowerCoolingGate` correctly refuses *new* holding when `asset.failed === true`, but a lot already inside a cooler that fails via `inspectInfrastructureAsset`/`advanceInfrastructureNight` keeps `structure.condition = 100` and continues to decay at the cool rate (decayPerDay 1) instead of the warm/no-cooler rate (24 °C/55 % RH, decayPerDay ≈ 4.75). Grace at sale is only applied by `flowerLotHoldingFailed` in the lifecycle-demand path.

**Evidence.** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` lines ~1302–1332; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor` (line ~1190), `#failedStorageSpoilageFactor` (line ~1203), `#flowerCoolingGate` (line ~458); `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` / `#advanceInfrastructureNight` (they set `asset.failed` and reduce `asset.conditionPct`, not `structure.condition`).

**Fix.** In `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, derive `holdingMode` from `flowerCoolingGate(state, lot.storageStructureId).ok` (cooler only when the linked asset is serviceable), and replace `flowerCoolerSpoilageFactor(linkedCooler)` with `failedStorageSpoilageFactor(state, lot.storageStructureId)`; pass `state` into the helper from `agronomy.ts#runNightSystems` (add the parameter to `advanceStoredCropQuality`'s signature).

**Regression scenarios.**
- Positive: a held florist-a lot in a cooler whose linked asset fails on night N loses grade to b/c/cull and quantity per the accelerated curve on nights N+1…, and sale settles at the decayed grade.
- Negative: a held lot in a serviceable cool humid cooler decays at exactly today's rate (`decayPerDay = 1 × spoilageFactor 1`) and keeps florist-a over the same nights.

### FC3-COLD-STORE-FLAG-DEAD — cold-store flood multipliers never reach the cooler

**Claim.** `COLD_STORE_FLOOD_DAMAGE_FACTOR` (0.5) and `COLD_STORE_FLOOD_PROTECTION_FACTOR` (0.5) are applied in `applyFloodAssetExposure` only when `structure.coldStore === true`. Neither `buildFlowerCoolerStructure` (structure literal at lines ~627–639) nor `flowerCoolerStructureTemplate` sets `coldStore`; `StructureState` only gains the field via a module augmentation in `infrastructure-assets.ts#declare module`. The cooler therefore takes the ordinary flood exposure and gets no cold-store protection benefit, contradicting the current implementation note that the factors "price and protect the cooler".

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts` lines ~131–132, ~1814–1826; grep `coldStore` across `src/farmbench` shows only declarations, UI reads and an unrelated `emergency-response.ts` literal, never the cooler builders.

**Fix.** Set `coldStore: true` on the structure created in `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` and returned by `src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate`; alternatively change the guard in `applyFloodAssetExposure` to detect `capacityUnit === FLOWER_SALE_UNIT && (bunchCapacity ?? 0) > 0` so it cannot drift from `flowerCoolerStructures`.

**Regression scenarios.**
- Positive: a built cooler exposed to a damaging flood takes half the ordinary structure condition loss, and a paid `protect_assets` stamp halves the remaining cold-store exposure.
- Negative: an ordinary barn with the same flood severity still takes the full unmodified exposure.

### FC3-HOLD-FLOWERS-ALIAS — enabling hint points to a tool that cannot hold bunches

**Claim.** `ENABLING_TOOL_NAME_ALIASES` maps `hold_flowers → hold_produce`. `noticeEnablingTool`/`resolveEnablingTool` apply that map, so `FLOWER_COOLER_READOUT: 'hold_flowers'`, `flowerCoolerAlerts` (message "hold flowers with hold_produce"), `get_storage_status` and several sale refusals tell the agent to call `hold_produce`. `hold_produce` resolves `produceHoldingProfileForCrop` and rejects a flower lot with `NON_PRODUCE_CROP` because flowers are catalog class `ornamental`, not `produce`. The live route is `manage_storage action=hold_flowers` (`storage.ts#holdFlowers`), which is not a registered standalone tool name.

**Evidence.** `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` line ~5; `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` lines ~2675–2676 and `#NOTICE_TOOL_BY_CODE` line ~4525; `src/farmbench/tools/registry/observability.ts` lines ~358–393; `src/farmbench/tools/registry/storage.ts#holdProduce` lines ~3143–3150; `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` lines ~717–724.

**Fix.** Remove `hold_flowers: 'hold_produce'` from `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` and replace every bare `hold_flowers` hint with the parsed reference `manage_storage action=hold_flowers` (validated by `enabling-tool-integrity.ts#parseToolReference`, regex `action[:=]`). Update `observe-alerts.ts#flowerCoolerAlerts`, `observability.ts#getStorageStatus`, `observe-views-slices.ts`, `market-channels.ts#sell_direct` and `diversification.ts#settle_florist_demand` to emit the corrected reference; keep `flowerEnterpriseObservation#enablingTools` as the model.

**Regression scenarios.**
- Positive: every `hold_flowers`-derived hint passes `validateToolReference` against `providerVisibleTools()` and dispatching the hint's tool+action actually stamps a bunch lot into the cooler.
- Negative: no observation, notice or tool result advertises a bare `hold_flowers`/`hold_produce` hint for a flower lot; `enablingToolCoverageReport` reports zero unresolved hints.

### FC3-NAV-DOUBLE-COUNT — one cooler priced twice in the structures NAV bucket

**Claim.** `buildFlowerCoolerStructure` creates both a `StructureState` with `fullResaleValueCents = 500_000` and a linked infrastructure asset whose registration cost is `FLOWER_COOLER_CAPITAL_CENTS = 400_000`. `computeNav` sums `structureNavBasisCents(structure)` (the 500,000c full-resale basis) **plus** `infrastructureAssetNavValueCents(state)` (400,000c × condition, less failure write-down) into `sums.structures`, and that bucket is a NAV asset. Building one cooler therefore adds 900,000c of structure value for 400,000c of cash. `computeDetailedNav` delegates to `computeNav`, so the same double count appears in the breakdown. `lat.md/scoring.md` states the audit buckets "stay outside the NAV sums because their value is already inside structures or obligations", which the current code does not do.

**Evidence.** `src/farmbench/engine/scoring.ts#computeNav` lines ~788–796 and `#structureNavBasisCents` lines ~431–437; `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` lines ~27–39; `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` line ~76; `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` lines ~617–639.

**Fix.** In `src/farmbench/engine/scoring.ts#computeNav`, exclude an infrastructure asset from `infrastructureAssetNavValueCents` when its id matches a structure's `infrastructureAssetId` already priced in `sums.structures` (or, symmetrically, skip `structureNavBasisCents` for such structures); keep the `infrastructureAssetNavCents` field as an audit-only sub-bucket outside the total. Apply the same rule to grain bins/silos so opening NAV stays consistent.

**Regression scenarios.**
- Positive: opening state plus one built cooler increases `computeNav(...).structures` by exactly the condition-scaled 500,000c resale basis (and `reconcileNavBreakdown` still sums).
- Negative: after `sell_structure`, neither the structure nor its linked asset contributes to `structures`, and the forced basis applies exactly one haircut.

### FC3-STALE-ASSET-AFTER-SALE — disposal leaves the linked infrastructure asset behind

**Claim.** `sell_structure` removes the structure from `state.structures` and clears `housingId`/`layUpStructureId`/protected seams, but never removes `structure.infrastructureAssetId` from `state.extendedSystems.infrastructure.assets`. After selling the flower cooler, `flower_cooler_asset` remains failed/serviceable state, keeps contributing its registration basis to `computeNav`, keeps appearing in `get_infrastructure_status`, and can still emit failure/due notices. `assertStateInvariants` does not reject a structure-less infrastructure asset.

**Evidence.** `src/farmbench/tools/registry/structures.ts#sell_structure` handler lines ~307–338; `src/farmbench/engine/infrastructure-assets.ts#infrastructureAssetNavValueCents` path via `scoring-nav-helpers.ts`; `src/farmbench/engine/state/invariants.ts#assertInfrastructureState` lines ~3021–3090.

**Fix.** In `src/farmbench/tools/registry/structures.ts#sell_structure`, build the returned `extendedSystems.infrastructure.assets` by filtering out `structure.infrastructureAssetId ?? structure.id` alongside the structure removal; also clear any lot's `storageStructureId` pointing at the sold structure if the `structureInUse` guard is ever relaxed. In `assertInfrastructureState`, reject or flag an asset whose `id` equals a sold structure's former linked id only if a reverse index is persisted (optional hardening).

**Regression scenarios.**
- Positive: selling the cooler removes both the structure and `flower_cooler_asset`, NAV structures drops by exactly one basis, cash increases by the condition-scaled net proceeds, and `flowerCoolingGate` returns `COOLING_REQUIRED` with `build_structure`.
- Negative: a sale rejected by `structureInUse` (bunches still inside) leaves both structure and asset unchanged.

## Medium

### FC3-FIXED-SETPOINTS — no agent-controlled holding correction (carried FC-L2)

**Claim.** `FLOWER_COOLER_BUILD_SPEC` fixes `holdingTempC = 3.5`, `holdingRhPct = 92.5`; `holdFlowers` copies these onto the lot and explicitly lists caller `holdingTempC`, `temperatureC`, `holdingRhPct`, `relativeHumidityPct` as `ignoredArgs`. There is no tool to warm or tighten the hold, so the agent cannot trade energy cost against grade preservation or correct a warmer-than-target store. This upgrades the prior Low to Medium because the cold-chain decision is the core persona decision.

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` line ~370, `#flowerCoolingGate` lines ~472–480; `src/farmbench/tools/registry/storage.ts#holdFlowers` lines ~1812–1821.

**Fix.** Add a bounded `set_cooler_hold` action to `src/farmbench/tools/registry/storage.ts#storageToolEntries` that validates temperature in the published 2–5 °C band and RH 85–95 %, writes `StructureState.holdingTempC/holdingRhPct`, and is reflected by `flowerCoolerOperatingCostCents`; keep caller values out of `holdFlowers`.

**Regression scenarios.**
- Positive: a permitted setpoint change moves nightly decay and the next energy debit in the published direction.
- Negative: an out-of-band setpoint is refused with `VALIDATION_ERROR` and today's decay/cost are unchanged.

### FC3-COST-ALWAYS — energy/handling posted for an empty or failed cooler (carried FC-L1)

**Claim.** `postFlowerCoolerOperatingCost` iterates every `flowerCoolerStructures(state)` and posts one once-keyed energy/handling debit per day; it never checks load or `flowerCoolingGate` serviceability. At the default setpoints that is 1,485c + 225c = 1,710c every night (≈ 623,150c per year) even with zero bunches or a failed asset.

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost` lines ~683–717, `#flowerCoolerOperatingCostCents` lines ~644–673; live caller `src/farmbench/engine/market-system.ts` line ~551.

**Fix.** In `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`, post the full energy/handling amount only when `flowerCoolerLoadBunches(state, structure.id) > 0 && flowerCoolingGate(state, structure.id).ok`; otherwise post a published standby energy amount (or nothing for a failed asset), keeping the once key unchanged.

**Regression scenarios.**
- Positive: a loaded, serviceable cooler posts exactly today's 1,710c/day.
- Negative: an empty or failed cooler posts only the disclosed standby amount, and a second Night call with the same once key posts nothing twice.

### FC3-NO-PARTIAL-FILL — no partial capacity acceptance

**Claim.** `flowerCoolerCapacityGate` refuses when `requestedBunches > remainingBunches` and returns `COOLER_FULL` with `remainingBunches`; `holdFlowers` does not split the lot. No `split`/`split_lot` action exists in `storageToolEntries`. A partially full cooler with 100 bunches free therefore cannot accept a 500-bunch lot at all, and the agent has no public tool to divide it.

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` lines ~519–539; `src/farmbench/tools/registry/storage.ts#holdFlowers` lines ~1800–1806; grep for `split` in `storage.ts` → no match.

**Fix.** In `flowerCoolerCapacityGate`, return `acceptedBunches: Math.min(requestedBunches, remainingBunches)` and an `overflowBunches` field with `code: 'PARTIAL_FILL'` (register the code per FC3-COOLER-CODES-UNREGISTERED); in `holdFlowers`, hold `acceptedBunches` and leave the remainder on the source lot, reporting both ids.

**Regression scenarios.**
- Positive: a 500-bunch lot with 100 free places 100 bunches in the cooler and leaves 400 on the source lot, with `PARTIAL_FILL` and both quantities disclosed.
- Negative: a full cooler accepts zero bunches and returns `COOLER_FULL` non-destructively.

### FC3-OBSERVATION-GAP — no consolidated cooler readout in `buildObservation`

**Claim.** `buildObservation` exposes flower economics (`flowerEnterprise`) and generic alerts, and `flowerCoolerAlerts` only emits failed/full alerts; `get_storage_status#flowerLots` publishes lot-level grade/vase life/holding temp/RH. No surface reports one cooler's current load vs capacity, setpoints, nights held, spoilage factor and structure condition together with the next enabling tool, as the prompt requires.

**Evidence.** `src/farmbench/engine/observe.ts#buildObservation` (grep `cooler` → only an unrelated postharvest `coolerWorking` field); `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` lines ~2666–2705; `src/farmbench/tools/registry/observability.ts` lines ~342–394.

**Fix.** Add a `flowerCooler` view with `basis: 'persisted-state'`, `settlementInput: true`, fields `{structureId, assetId, conditionPct, failed, capacityBunches, heldBunches, remainingBunches, holdingTempC, holdingRhPct, nightsHeld, spoilageFactor, enablingTool}` to `src/farmbench/engine/observe.ts#buildObservation`, sourced from `flowerCoolerStructures`, `flowerCoolerLoadBunches`, `flowerCoolerCapacityGate` and `flowerCoolerSpoilageFactor`; publish it whenever a cooler exists.

**Regression scenarios.**
- Positive: after building and loading a cooler, one observation row shows every field above and names `manage_storage action=hold_flowers` (or `sell_direct` when full).
- Negative: with no cooler, the view is absent and `COOLING_REQUIRED` alert names `build_structure`.

### FC3-HINT-OVERRIDE — `holdFlowers` hides the gate's next step

**Claim.** `flowerCoolingGate` returns a precise `enablingTool` (`build_structure` when none exists, `repair_structure` when unserviceable), but `holdFlowers` spreads `cooling.data` and then overwrites `enablingTool: 'hold_flowers'`. An agent refused for "no flower cooler" is told to hold flowers instead of building one; `flowerCoolerCapacityGate`'s over-capacity hint `sell_product` is similarly off-route (bunches should go through a florist outlet, and partial fill/overflow is not offered).

**Evidence.** `src/farmbench/tools/registry/storage.ts#holdFlowers` line ~1797; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` lines ~444–470, `#flowerCoolerCapacityGate` lines ~526–538.

**Fix.** In `src/farmbench/tools/registry/storage.ts#holdFlowers`, remove the trailing `enablingTool: 'hold_flowers'` override so the gate's hint survives; in `flowerCoolerCapacityGate`, set the over-capacity hint to `manage_storage action=hold_flowers` plus the disclosed `remainingBunches`.

**Regression scenarios.**
- Positive: no-cooler refusal names `build_structure`; failed-cooler refusal names `repair_structure`.
- Negative: a non-ornamental lot still returns `NON_ORNAMENTAL_LOT` with `enablingTool: 'hold_flowers'` (the correct hint for a valid lot), unchanged.

## Low

### FC3-TEMPLATE-DEAD — unused template duplicates the build shape

**Claim.** `src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate` is exported but has zero live callers; `buildFlowerCoolerStructure` re-creates the same structure object inline. The two can drift (e.g., a future `coldStore: true` added to one only).

**Evidence.** grep `flowerCoolerStructureTemplate` across `src/` → only its definition; `infrastructure-assets.ts#buildFlowerCoolerStructure` lines ~623–640.

**Fix.** In `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`, call `flowerCoolerStructureTemplate(id)` from `scenario.ts` and spread it into the appended structure; add a parity assertion in `assertInfrastructureState` on the fixed spec.

**Regression scenarios.**
- Positive: building a cooler produces a structure byte-equal to the template for the same id.
- Negative: a template edit changes the built structure without touching the builder.

### FC3-INVARIANT-GAP — structure setpoint/capacity fields are not validated

**Claim.** `assertStorageAssignments` checks lot-unit/structure-unit compatibility and `structure.capacity` occupancy, but never validates `bunchCapacity`, `holdingTempC` or `holdingRhPct` on `StructureState`. Lot-level `storageQuality` setpoints are bounded in `invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`; the structure-level copies are not.

**Evidence.** `src/farmbench/engine/state/invariants.ts#assertStorageAssignments` lines ~809–901; `src/farmbench/engine/state/storage-state.ts#StructureState` lines ~33–36; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` lines ~200–207.

**Fix.** In `src/farmbench/engine/state/invariants.ts#assertStorageAssignments`, for structures with `capacityUnit === 'bunch'` require `bunchCapacity` to be a positive finite integer equal to `capacity`, and require `holdingTempC` finite in `-30..50` and `holdingRhPct` finite in `0..100` when present.

**Regression scenarios.**
- Positive: a built cooler with 2,400 bunches, 3.5 °C and 92.5 % RH passes the hub.
- Negative: a forged structure with `bunchCapacity: 0` or `holdingTempC: NaN` is rejected with a subsystem-specific `TypeError` at the phase boundary.

### FC3-BUILD-NO-PLACEMENT — no siting gate for the cooler

**Claim.** `build_structure` for `flower_cooler` takes only a fixed kind, refuses extra keys (`sqFt`, `capacityBu`, `contractorId` echoed as ignored), and `buildFlowerCoolerStructure` adds the asset without a `fieldId`. No `infrastructureBlocksField`/`infrastructureFieldGate` check runs, so a cooler can be sited on a field blocked by failed drainage assets and has no field linkage for `failedInfrastructureKinds`.

**Evidence.** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` build branch lines ~383–443; `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` lines ~617–622; `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` lines ~1247–1257.

**Fix.** Add an optional `fieldId` to the `build_structure` inputSchema, validate it against `state.fields`, call `infrastructureFieldGate(state, fieldId)` and refuse a blocked field with the gate's code, then pass `fieldId` through `buildFlowerCoolerStructure` to `addInfrastructureAsset`.

**Regression scenarios.**
- Positive: a cooler built on an unblocked field carries `fieldId` and appears in `failedInfrastructureKinds(fieldId)` when failed.
- Negative: building on a field with a failed `culvert` returns `FIELD_BLOCKED_BY_CULVERT` with `repair_infrastructure_asset` and no structure/ledger change.

## Resolved since prior audit

The prior pack (dated 2026-12-16) is a historical lead only; current source was re-derived independently. Items confirmed **still present, not re-reported as open**:

- **F-C1/F-C2 (build + capacity gate):** `build_structure` reaches `buildFlowerCoolerStructure`, and `flowerCoolerCapacityGate` is live via `holdFlowers`, returning `COOLER_FULL` with capacity detail. Source-verified; note the code-registration defect (FC3-COOLER-CODES-UNREGISTERED) is newly identified downstream of that path.
- **F-C3/F-C4/F-C5 (cooling gate, operating cost, nightly decay):** `flowerCoolingGate` gates holding and the direct florist sale path, `postFlowerCoolerOperatingCost` posts a once-keyed daily energy/handling entry from the market Night system, and `advanceStoredCropQuality` decays bunches from persisted structure temperature/RH and nightly ordinal. Source-verified; gaps in failure propagation and load-awareness are reported above as FC3-FAILED-COOLER-NO-DECAY and FC3-COST-ALWAYS.
- **Registration/NAV/repair basics:** `INFRASTRUCTURE_ASSET_KINDS` includes `flower_cooler`; `addInfrastructureAsset` records `conditionPct: 100` and due day 150; `structureResaleValueAtCondition` prices resale; `clearLinkedStorageFailure` clears only at full condition; `infrastructureFieldGate` discloses failed ids/kinds with `repair_infrastructure_asset`.
- **Prior open items FC2-FIXED-SETPOINTS and FC2-COST-ALWAYS:** re-verified as still open and re-filed at Medium as FC3-FIXED-SETPOINTS and FC3-COST-ALWAYS with sharper fixes.
- **Carried economic caveat F-C6:** still unevidenced; no seed was run, so no profitability claim is made.

Back to the [pack index](README.md).
