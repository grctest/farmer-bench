# Findings and fixes - greenhouse / protected high-value crop farmer

Ranked by severity, then by the stage where they bite. Every finding is `source-verified` unless marked `committed-artifact`. No finding rests on a runtime probe. Ids are this report's own; the two carried items from the scenario notes are cross-referenced in their entries.

## Summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 1 | GHV6-06 |
| High | 9 | GHV6-01, 02, 03, 04, 05, 07, 08, 09, 17 |
| Medium | 8 | GHV6-10, 11, 12, 13, 14, 15, 26, 27 |
| Low | 9 | GHV6-16, 18, 19, 20, 21, 22, 23, 24, 25 |

---

## High

### GHV6-01 - High - Provider mutation schemas drop required handler arguments

**Evidence.** `src/farmbench/tools/registry.ts#fallbackInputSchema` narrows generated mutation schemas through `#mutationToolArgKeys`, which keeps a key only when one of its words appears in `description + name + action`. The handler surface already contains the keys (`fallbackArgKeysFor`), but they are dropped. Measured from `exportToolSchemas()` (source read, not a provider call):

| Tool | Required by the handler | Present in the exported schema |
| --- | --- | --- |
| `manage_greenhouse` | `fieldId`; `setpointC`; `targetHumidityPct` | none of them (`mode`, `beneficial_id`, `lot_id` are present) |
| `sell_direct` | `crop`; `quantity`; optional `lotId` | none (`channel` is present) |
| `sell_spot` | `quantity`; optional `lotId` | neither (`crop` is present) |
| `sign_marketing_contract` | `buyer`; `qty`/`quantity` | neither (`crop` is present) |
| `sign_specialty_contract` | optional `quantity`, `deliveryDay`, `deliverySlot` | none |

The committed parity test `tests/unit/tool-schema-parity.test.ts` (`canonical environmental keys are exposed and typed in closed schemas`) expects `manage_greenhouse.targetHumidityPct` to be present, so the checked-in contract and the live schema already disagree.

**Impact.** A schema-conforming native tool call cannot enable or set the greenhouse climate, scout, release beneficials, sell produce direct, sell spot, or sign a forward contract. The handlers reject the reduced calls (`NOT_FOUND`, `INVALID_SALE`, `VALIDATION_ERROR`). Text agents may still emit extra keys because the dispatcher's migration schema is broad, but the provider-facing contract is incomplete.

**Fix.** In `src/farmbench/tools/registry.ts#mutationToolArgKeys`, union the recorded handler surface (`handlerArgSurfaceFor(tool.name, { strict: true })`) into the candidate keys before filtering, so an argument the handler reads is never dropped for prose reasons. Keep the description-based filter only for keys outside that surface. Add `manage_greenhouse` to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` with `fieldId`, `setpointC`, `targetHumidityPct` as belt-and-braces, and name the entity in the tool description.

**Regression scenarios.** Positive: `exportToolSchemas()` for `manage_greenhouse` contains `fieldId`, `setpointC`, `targetHumidityPct`, and an AJV-valid `{action:'enable', fieldId:'F-001'}` reaches `enableGreenhouseClimate` and returns OK; `sell_direct` contains `crop`/`quantity` and an AJV-valid call reaches the handler. Negative: a caller price such as `priceCentsPerBu` on `sell_direct` stays absent and is still rejected/echoed, and an unknown key still fails `additionalProperties: false`.

### GHV6-02 - High - `plant_transplants` cannot meet its own population floor

**Evidence.** `src/farmbench/tools/registry-work-order-planting.ts#seedPopulationOutcome` refuses `transplantCells < 0.2 × targetPlantsPerAcre × bookedAcres`; `src/farmbench/engine/transplants.ts#MAX_TRANSPLANT_CELLS` is 20,000. With the catalog seed rates and the 40-acre opening field (or the two 20-acre opening zones): pumpkin 42,000 (21,000), dry bean 840,000, potato 140,800, sugar beet 440,000, cut flowers 360,000, sunflower flowers 144,000 - all above 20,000. `plant_transplants` has a closed schema with no zone scope, so it always books the whole field.

**Impact.** The transplant hand-off is unusable on the canonical opening for every supported crop. Dry bean is impossible on any field ≥1 acre (21,000 cells needed for one acre). The only reachable destinations are fields below ~19 ac (pumpkin), ~5 ac (potato/sunflower flowers), ~2 ac (cut flowers), ~1 ac (sugar beet) or <1 ac (dry bean), which the opening farm does not have.

**Fix.** In `#seedPopulationOutcome`, compare cells with the batch/field capacity the structure can actually serve rather than a fixed 20% of full-field target, or raise `MAX_TRANSPLANT_CELLS` per crop and let the establishment factor scale. Alternatively allow zone-scoped transplant orders by adding `zoneId`/`zones` to the `plant_transplants` schema. Whatever is chosen, publish the maximum plantable acres per crop in the tool data.

**Regression scenarios.** Positive: a 20,000-cell cut-flower batch books on a field whose target at 20% fits, and the establishment bonus reaches plant settlement. Negative: a zero-cell or over-cap batch is still refused before any batch is consumed, and a batch whose crop differs from the order's crop is refused.

### GHV6-03 - High - Under-cover beneficial control is incompatible with every persona crop

**Evidence.** `src/farmbench/engine/beneficials.ts#beneficialTargetsCrop` intersects `BENEFICIAL_PROFILES[*].targetPestIds` (`soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`) with `cropRelevantPestIds(cropId)` from `src/farmbench/engine/pests.ts#PEST_PROFILES`. The only crop ids carrying those pests are corn/corn_early and soybean. Pumpkin, potato, dry bean, sugar beet, cut flowers and sunflower flowers have no beneficial-targetable guild.

**Impact.** Every `manage_greenhouse action=beneficials` and `release_beneficials` call for this persona is refused `INCOMPATIBLE_BENEFICIAL`. The sticky-card alert and `nextTool` still recommend beneficials at count ≥20, so the agent is led into a dead action. The greenhouse's biological disease suppression (up to 0.5 off the mold factor) can never be used.

**Fix.** Add pest profiles and beneficial target rows covering the protected-cultivation crops (e.g. spider mites/aphids on cut flowers and potato, whitefly/thrips in greenhouse crops) in `src/farmbench/engine/pests.ts#PEST_PROFILES` and `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`; or, until that exists, make `greenhouseAlerts` and the `status.nextTool` check `beneficialTargetsCrop` and point at the climate/scout action instead.

**Regression scenarios.** Positive: a cut-flower field with a matching pest profile accepts a predatory-mite release and the suppression factor lowers pest quality below 1. Negative: a crop with no relevant guild is refused before any ledger entry, and the alert never names an incompatible release.

### GHV6-04 - High - The advertised protected yield multiplier is clamped away and season extension is dead

**Evidence.** `src/farmbench/engine/agronomy.ts` multiplies `protectedYieldFactor(field)` (1.06-1.35 from `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`) into `physicalQualityRaw`, then computes `physicalQuality = Math.max(0, Math.min(1, physicalQualityRaw * crustEmergenceFactor))`. The factor can only restore quality lost to other channels; it can never raise an unstressed stand above 1.0. `PROTECTED_STRUCTURES[*].seasonExtensionDays` (20-90) has no caller anywhere in `src/` (grep finds only its definitions), while `get_protected_structure_status` publishes it.

**Impact.** The headline 6-35% yield benefit is not delivered as advertised, and the 20-90-day season extension is not a mechanic at all (the frost buffer does extend planting/harvest windows indirectly, but the published number is not what drives it). The agent pays 6,000,000 cents for a 1.35 multiplier that is capped at 1.0.

**Fix.** Apply the protected factor as a separate, audited ceiling-restoring term rather than inside the `[0,1]` physical-quality clamp (for example, `min(protectedFactor, 1 + allowedUplift)` on the final harvested yield, with an invariant bound), or publish the real behaviour and remove the misleading multiplier from the profile. Wire `seasonExtensionDays` into the planting/harvest window helpers (`src/farmbench/engine/timing-curves.ts` and the frost gates) or remove it from the profile.

**Regression scenarios.** Positive: a protected field produces more than the same field unprotected under identical stress, and the harvest/planting window is longer by the published buffer. Negative: a field with no structure keeps a byte-identical state hash and a factor of exactly 1.

### GHV6-05 - High - A 1-acre structure applies field-wide effects

**Evidence.** `src/farmbench/engine/protected-cultivation.ts#protectedCoverAcres` returns 1 for a greenhouse and 0.25 for a cold frame, and `PROTECTED_STRUCTURES[*].coveredAcres` is the priced footprint. But `frostBufferC(field)` and `protectedYieldFactor(field)` read only `field.protectedStructure.kind`; the kill gates (`src/farmbench/engine/agronomy.ts#createAgronomySystem`), planting/harvest frost gates and `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` apply the buffer to every acre and every zone of the field. `protectedCoverAcres` is used only in `manage_greenhouse status` and one planting data row.

**Impact.** 600,000 cents of cold frame gives +1 °C across 40 acres; 6,000,000 cents of greenhouse gives +4 °C across 40 acres plus stress relief on 40 acres, while the profile says 1 acre. That is a large, silent economic advantage and a misrepresentation of what was bought.

**Fix.** Scope the effects to the covered area: apply the buffer/yield factor per zone or by `protectedCoverAcres / field.acres` (with the same proportional rule used by `zoneFactor`), or price the structure by field acres. Publish the affected acres in status.

**Regression scenarios.** Positive: a 1-acre structure on a 40-acre field moves only the covered zone's frost verdict, and the other zone stays at the open-ground verdict. Negative: a field with no structure is unchanged, and a structure's covered acres never exceed the field.

### GHV6-06 - Critical - The post-harvest premium is booked to NAV but never paid in cash

**Evidence.** `src/farmbench/engine/postharvest.ts#processHarvestLot` computes `processedValue = valuePerKg × keptKg × (1 + valuePremiumPct/100)` and posts the premium as `inventory` debit / `other_income` credit. NAV counts `lot.valueCents` (`src/farmbench/engine/scoring.ts#collectRawSums`). `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` pays `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for an ordinary lot; only `processed_*` finished goods set `bookValueIsCostBasisOnly`. Graded post-harvest lots keep the raw product id, so every non-finished outlet caps them at market.

**Impact.** The premium raises the score immediately and can only be kept by holding the lot to terminal NAV; selling it destroys the premium. It is also a repeatable NAV mint where the premium exceeds the cash cost: `wash_pack` charges 25 cents/kg (0.8 min/kg × 30 + 1 energy) and pays an 18% premium - on cut flowers at ~1,791 cents/kg that is ~322 cents/kg of premium against 25 cents/kg of cost, ~1.29M cents per 4,000-kg day. On potato, pumpkin and dry bean the labour alone exceeds the premium, so the line is a pure loss.

**Fix.** Either stop booking the premium as a NAV asset/income (keep it as a memo until realized), or let graded post-harvest lots settle from their engine register (`gradedLotPriceCentsPerKg`) with `bookValueIsCostBasisOnly`-style treatment, so the premium is payable at a real outlet and cannot be farmed by holding. The line's labour rate and premium bands should also be reconciled so a line cannot pay a premium far above its cost.

**Regression scenarios.** Positive: processing a lot and selling it yields the same economics the status shows (premium paid or not booked), and terminal NAV does not exceed the cash path by the premium. Negative: a second pass on the same lot is still refused, and a caller price still cannot set the premium.

### GHV6-07 - High - Post-harvest line capital has no supported exit

**Evidence.** `src/farmbench/tools/registry/structures.ts#structureInUse` refuses to sell a structure backing a live line with `enablingTool: 'decommission_postharvest_line'` or `'decommission_processing_line'`. `src/farmbench/engine/postharvest.ts#decommissionPostharvestLine` and `src/farmbench/engine/value-added-processing.ts#decommissionProcessingLine` exist, but `listTools()` contains no `decommission` tool and no alias.

**Impact.** The 1,200,000-cent wash/pack line, 900,000-cent cooler, 700,000-cent forced-air, 500,000-cent grader or 350,000-cent flower bench can never be released or resold. The capital is permanently locked, and the `equipment` ledger balance never clears.

**Fix.** Register `decommission_postharvest_line` and `decommission_processing_line` in `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (or a dedicated registry group) dispatching to the existing engine functions, with an enabling-tool hint back to `sell_structure` for the released structure. Add a regression test that the names exist and that the structure sale succeeds after decommissioning.

**Regression scenarios.** Positive: build a line, decommission it, then `sell_structure` the line's structure and recover the condition-scaled resale. Negative: `sell_structure` while the line is live is still refused with the decommission hint, and decommissioning twice is refused.

### GHV6-08 - High - `settle_specialty_contract` bypasses gates the other outlets enforce

**Evidence.** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` imports and calls `assertLotSaleable` (moisture/ornamental) and `lienSaleGuard`, but never imports or calls `gradedLotSaleGate`/`gradedLotSettlementBlock` (`src/farmbench/engine/value-added-processing.ts`), `flowerCoolingGate` (`src/farmbench/engine/infrastructure-assets.ts`), `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts`), `cropShareReservedQuantity`/`haulReservedQuantity` (`src/farmbench/engine/market-sale-paths.ts`), or any delivery-window check. `sell_direct` (`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`) call those gates.

**Impact.** An expired or withdrawal-held graded lot, a flower lot with no cooler, a lot under a food-safety hold or residue withdrawal, or a lot reserved for a crop-share or haul can settle for cash through the specialty outlet. The signed contract's delivery window is also not enforced (no standing or late penalty), although `postSpecialtySettlement` removes the scheduled delivery item. One outlet is weaker than the others, which defeats the "every sale outlet enforces the same gates" contract.

**Fix.** In the settlement handler, before pricing: call `gradedLotSettlementBlock` for graded lots, `flowerCoolingGate` for flower lots, `lotConsumptionBlock` for ordinary lots, and the reservation helpers; validate the contract delivery day/slot against the clock. Reuse the exact blocks `sell_direct` uses rather than a parallel check.

**Regression scenarios.** Positive: a valid conforming florist lot with a cooler and filed documents settles and pays the 18-cent/bunch premium. Negative: a spoiled graded lot, a held lot, a reserved lot, or a flower lot with no cooler is refused with the same code as `sell_direct`, and no cash moves.

### GHV6-09 - High - Certification premium is prorated by acres over sale units

**Evidence.** `src/farmbench/engine/certifications.ts#certificationPremiumPct`: `definition.premium_pct × Math.min(1, application.acres / saleUnits)` for crop certifications, where `saleUnits` is the quantity sold in lot units (bunches, pounds, bushels). `resolveCertificationSale` publishes the same `prorationBasis`.

**Impact.** 40 certified acres selling 2,400 bunches pays `12% × 40/2400 = 0.2%`, not 12%; a 10,000-lb pumpkin sale pays 0.048%. The comparison is dimensionally meaningless (acres against product units), and there is no cumulative annual cap, so splitting the same sale into 40-unit chunks pays the full premium on every chunk.

**Fix.** Remove the acreage/sale-unit proration for crop certifications (the premium is a percentage of the sale), or price a fixed per-acre premium against enrolled acres with a yearly once-keyed cap. If proration is intended, compare like units (e.g., certified acres against harvested acres) and cap the annual total.

**Regression scenarios.** Positive: a 40-acre local-CSA application selling 2,400 bunches receives the full 12% (or the documented per-acre amount) once. Negative: a suspended or record-incomplete application pays 0% and the withheld reason is published, and a second sale of the same annual cap pays nothing extra.

### GHV6-17 - High - No fixed-seed protected-cultivation margin exists (carried GRH-01)

**Evidence.** `docs/reference/scripted-year-baseline.json` is the only committed 365-day anchor: opening NAV 35,110,638c; terminal 12,064,668 / 7,602,436 / 18,512,657c on seeds 1/2/3; profit -23,045,970 / -27,508,202 / -16,597,981c; `profitable: false` and `harvestedCropLots: 0` on all three. It exercises no protected structure, post-harvest line or transplant. The flower lenses in the same artifact are one-day paired deltas (4,946-15,960 cash cents on seed 3), not season margins. No artifact in `docs/reference/` names a protected-cultivation season.

**Impact.** Structure/line capital and nightly energy repayment are unproven. One seed cannot establish persona profitability, and the generic unprofitable baseline cannot be used either way. Economic viability is not established.

**Fix.** Add a deterministic protected-cultivation scenario to the scripted runner (`src/farmbench/runner/scripted.ts#runScriptedFarmYears` or a scenario-library driver) that builds a structure, enables climate, raises (where reachable) or plants, harvests, processes and sells, and commit its fixed-seed artifact beside `docs/reference/scripted-year-baseline.json`. Publish the seed, ruleset, opening and horizon with it.

**Regression scenarios.** Positive: the fixed-seed protected run reaches a terminal outcome, its NAV identity reconciles, and the artifact records whether it repaid structure, line and energy. Negative: a run that never builds a structure or line is not labelled protected, and an unprofitable run is never published as profitable.

---

## Medium

### GHV6-10 - Medium - Direct-channel premium is capped by lot book value

**Evidence.** `src/farmbench/engine/direct-channels.ts#directSalePriceCents` raises the quote by `headlinePremiumPct × standing/100`; `sell_direct` passes that as `marketPriceCentsPerUnit` into `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, which pays `min(lot value per unit, grade-adjusted quote)`. A cut-flower lot's value is `650 × quality.valueFactor × flowerCutHoursValueFactor` with both factors ≤1 (`src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/labor.ts#flowerCutHoursValueFactor`), so it never exceeds the 650-cent base, while the florist direct quote is ~767 cents.

**Impact.** The 18% florist and 22% CSA premiums are advertised but never paid on ordinary harvested lots. The only premium above book value that reaches cash is certification, applied after the cap.

**Fix.** Make the channel premium part of the engine value authority rather than a quote that the book-value cap erases: for example, stamp a state-derived channel premium factor on the sale and let `settledLotPriceCents` use `min(max(lot value, channel quote), channel quote × bound)` with an audited bound, or treat harvested-lot book value as a cost basis (not a revenue mark) so the quote governs. Do not accept a caller price.

**Regression scenarios.** Positive: a florist_a bunch lot with book value 600 and quote 767 settles at the channel quote (bounded), and the receipt shows the premium. Negative: a lot with no quote still pays zero, and a caller-supplied price is still ignored.

### GHV6-11 - Medium - Climate-enabled structures pay both flat and climate energy

**Evidence.** `src/farmbench/engine/automation.ts#runNightAutomations` calls `advanceProtectedNight`, which charges `PROTECTED_STRUCTURES[kind].energyCentsPerNight` for every structure. `src/farmbench/engine/labor-system.ts#runNightDomainPasses` then calls `advanceGreenhouseNight`, whose climate loop charges `CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay` per climate field. The aggregate memo guard in `advanceGreenhouseNight` only skips the second flat posting.

**Impact.** A closed greenhouse pays 900 + 800 = 1,700 cents/night (~620,500/year) instead of one charge; heat mode pays 900 + up to 4,800. This materially worsens the already-unproven protected margin.

**Fix.** In `advanceProtectedNight` (or the automation caller), skip structures whose field carries a `greenhouseClimate` seam, or make `advanceGreenhouseNight` the single energy authority for managed structures and the flat path the authority for unmanaged ones. Add a once-keyed memo per structure/night.

**Regression scenarios.** Positive: a climate-enabled greenhouse posts exactly one energy entry per night. Negative: an unmanaged structure still posts its flat energy, and a short-cash night posts nothing twice.

### GHV6-12 - Medium - `manage_greenhouse action=disable` removes the cover, not just the climate

**Evidence.** `src/farmbench/engine/greenhouse-climate.ts#disableGreenhouseClimate` resolves the installed structure and calls `clearProtectedStructureSeams`, which removes `field.protectedStructure`, `field.greenhouseClimate` and the `extendedSystems.protectedStructures` record (`src/farmbench/engine/protected-cultivation.ts#clearProtectedStructureSeams`). The `state.structures` NAV row is kept and no proceeds are posted.

**Impact.** The advertised "disable the climate loop" silently ends the frost buffer and yield factor and orphans the structure. Re-enabling is impossible without rebuilding (new id, second NAV row). The agent may expect a reversible toggle.

**Fix.** Make `disable` remove only the climate seam (keep the cover and its structure record), and expose a separate removal/sale path for the cover. If disposal is intended, rename the action and post the resale proceeds.

**Regression scenarios.** Positive: disable removes the climate seam, keeps `protectedStructure` and the frost buffer, and `enable` can re-add climate. Negative: a structure with no climate is refused; a sold structure still clears both seams.

### GHV6-13 - Medium - The protected-structure cap is enforced only after the build

**Evidence.** `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` never reads `MAX_PROTECTED_STRUCTURES`; `src/farmbench/engine/state/invariants-extra.ts` throws when `structures.length > MAX_PROTECTED_STRUCTURES` (20).

**Impact.** A 21st build returns OK and commits state that fails the next validated tick with a `TypeError`. In a scored attempt that is a harness-fault path, not a clean refusal. Requires 21 protected fields and ~12.6M cents of cold frames (or more cash), so it is an edge, but it is state-corrupting.

**Fix.** Check the cap in `buildProtectedStructure` before the cash or ledger step and return a domain code (e.g. `RECORD_CAP_EXCEEDED`) with the invariant as a backstop.

**Regression scenarios.** Positive: the 20th build is accepted, the 21st is refused with no ledger change. Negative: the invariant still rejects a hand-crafted 21-record state.

### GHV6-14 - Medium - Structure capital is booked to `equipment`, sales credit `structures`

**Evidence.** `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` and `src/farmbench/engine/postharvest.ts#buildPostharvestLine` debit `equipment`. `src/farmbench/tools/registry/structures.ts` sale path credits `structures` (and debits `cash`, plus gain/loss). `CHART_OF_ACCOUNTS` has both asset accounts.

**Impact.** The balance sheet shows an equipment asset that never clears and a structures balance driven negative by sales. NAV is unaffected because `computeNav` reads `state.structures`, but financial reports and any ledger-based reconciliation are wrong. The post-harvest line's equipment balance can never clear at all.

**Fix.** Debit `structures` in both build functions (matching the sale), and migrate nothing: the ledger is per-run, so the only change is the account id in new postings.

**Regression scenarios.** Positive: after build and sale, the `structures` account balance equals the structure's book value and the `equipment` account is unchanged. Negative: NAV is unchanged by the fix and a balanced posting is still required.

### GHV6-15 - Medium - Sticky-card counts are not linked to pest pressure

**Evidence.** `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` computes `count = floor(noise × MAX_STICKY_COUNT × (0.5 + min(1, degreeHours / DEGREE_HOUR_PRESSURE_SCALE)))`, where `noise` is a `uniform` draw on the `imagery` stream. It never reads `PEST_PROFILES`, `PestPressure`, disease pressure or beneficial releases. `releaseGreenhouseBeneficials` does not lower it.

**Impact.** The sticky card is a bounded random number correlated only with heat degree-hours. It cannot tell an agent whether pests are present, and a release cannot be seen to work. The alert at 20 recommends a release that (for this persona) is incompatible.

**Fix.** Derive the count from the field's live pest pressure for the crop's profile (with bounded observation noise and a cap), and subtract active beneficial suppression. Keep the noise band wide enough not to reveal the exact pressure.

**Regression scenarios.** Positive: a field with higher pest pressure reports a higher noisy count on average, and a release lowers it. Negative: the count stays 0-40 and never exposes the exact pressure or the pressure id.

### GHV6-26 - Medium - `repair_structure` is unreachable for protected-cultivation structures

**Evidence.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (`repair_structure`) requires `structure.constructReady === true`, a completed `construct` order whose `effectData.structureId` matches and whose id equals `structure.lastConstructWorkOrderId`, and a delivered loader. `buildProtectedStructure` writes no `constructReady`/`lastConstructWorkOrderId`/`lastConstructMachineId`. `start_work_order` does accept a `structureId`, but `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` returns state unchanged for `construct_structure`, and only `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` sets `constructReady` (for infrastructure assets). Meanwhile `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` lowers every structure's condition 0.5/month.

**Impact.** The tool description promises protected-cultivation repair, but the condition decay has no reachable recovery. Resale value silently falls and the agent cannot restore it.

**Fix.** Either set the construct fields when a protected structure is built (or route the build through a real construct work order), or let `repair_structure` accept a protected structure id with an engine-quoted repair without a construct order. Publish the quote in the tool data.

**Regression scenarios.** Positive: after a year of wear, repairing a greenhouse restores condition and resale and posts `repairs`/`cash`. Negative: an unknown structure is refused and a full-condition structure returns `STRUCTURE_AT_FULL_CONDITION`.

### GHV6-27 - Medium - Greenhouse Night math uses regime-less weather, not the run's weather

**Evidence.** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` calls `dailyWeather(seed, clock.day)`; `#greenhouseEnergyFactorForDay` and `#greenhouseDiseaseFactorForDay` do the same. `dailyWeather(seed, day, regime = 'normal')` has no year index and defaults to the normal regime. Field settlement and the transplant helpers instead use `src/farmbench/engine/weather.ts#weatherForRunDay` / `#weatherForField`, which resolve the persisted climate regime for the year (and field microclimate). `transplantWeatherFactor` and `transplantNightForecast` correctly use `weatherForRunDay`.

**Impact.** Inside temperature, humidity drift, degree hours, disease pressure and the Night energy multiplier are computed from a different weather basis than the crop they are meant to protect. In a non-neutral regime year (drought, wet, heat, cool, variable) the greenhouse can heat or vent against weather the field never saw, and a multi-year run repeats the same day draws because the year index is absent.

**Fix.** Pass the persisted climate (and year index) through `weatherForRunDay` in every greenhouse weather read, matching `transplantWeatherFactor`; use the field-local `weatherForField` where the structure's microclimate matters.

**Regression scenarios.** Positive: for a heat-regime year the greenhouse energy factor and disease pressure are computed from the same regime-aware weather as field settlement, and year 2 differs from year 1. Negative: a neutral-regime single year reproduces the current draws exactly.

---

## Low

### GHV6-16 - Low - Energy and scouting are waived when cash is short (carried GRH-06)

**Evidence.** `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` returns unchanged when `cashCents < costCents` with no notice. `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergy` returns unchanged when cash is short. `chargeGreenhouseEnergyOrNotice` does emit a `GREENHOUSE_ENERGY_UNPAID` notice, but books no payable and leaves heat running. `scoutGreenhouse` still returns OK/cost 0.

**Impact.** A cash-poor farm gets free heat and free scouting; the shortfall never becomes a liability. The climate path at least discloses it.

**Fix.** Route all three through one helper that posts the notice and either accrues the unpaid amount to `accounts_payable` (like `payOrAccrue`) or refuses the service. For scouting, refuse with `INSUFFICIENT_FUNDS` or accrue.

**Regression scenarios.** Positive: a short-cash night emits one notice and the unpaid cents appear as a payable exactly once. Negative: a funded night posts exactly the normal utility entry and no payable.

### GHV6-19 - Low - Status disease factor omits the degree-hour term settlement applies

**Evidence.** `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` and `src/farmbench/engine/observe-views.ts` call `greenhouseDiseaseFactorForDay` (humidity/weather only). Settlement (`src/farmbench/engine/agronomy.ts`) calls `greenhouseSettlementDiseaseFactor`, which adds `min(1, heatingLoad) × degreePressure × 0.25`.

**Impact.** The agent's disease readout understates the factor that enters pest quality, especially in heat mode. (The GRH-03 fixed half - sticky counts + disease on status - is acknowledged and not re-reported.)

**Fix.** Use `greenhouseSettlementDiseaseFactor` with the persisted setpoint and degree hours in both read paths, or publish both values with their basis.

**Regression scenarios.** Positive: for one state the status factor equals the settlement input. Negative: a field with no climate seam stays neutral (1) and omitted.

### GHV6-20 - Low - Greenhouse alerts lack enabling tools

**Evidence.** `src/farmbench/engine/greenhouse-climate.ts#greenhouseAlerts`: the high-humidity alert and the scout-due alert have no `enablingTool`; the fault and pest alerts do. The prompt contract requires alerts to name their next tool.

**Impact.** An agent sees a problem but no remedy for humidity or overdue scouting.

**Fix.** Add `enablingTool: 'manage_greenhouse action=climate'` (or vent) for humidity and `'manage_greenhouse action=scout'` for the scout-due row, and validate them through the registry.

**Regression scenarios.** Positive: every greenhouse alert's tool resolves in `findTool`. Negative: no alert names a tool that is not registered.

### GHV6-21 - Low - `raise_transplants` names an enabling tool that cannot fix the prerequisite

**Evidence.** `src/farmbench/engine/transplants.ts#raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: 'manage_greenhouse action=enable'`; `enableGreenhouseClimate` itself requires `field.protectedStructure` (`PREREQUISITE`).

**Impact.** Following the hint loops back to the same refusal.

**Fix.** Return `enablingTool: 'build_protected_structure'` with the accepted kinds (`nursery`, `greenhouse`).

**Regression scenarios.** Positive: the hint resolves and building a nursery makes the next raise succeed. Negative: an unknown field is still refused first.

### GHV6-22 - Low - `plant_transplants` discards a queued order

**Evidence.** `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`plant_transplants`): when `createPlantingWorkOrder` returns `QUEUED`, the handler returns the original `state` with `PLANTING_NOT_BOUND` even though the response reports `workOrderStatus: 'queued'`.

**Impact.** The reported queued order does not exist, so the agent cannot activate it later; it must retry from scratch. The batch is not consumed, so nothing is corrupted.

**Fix.** Return `created.state` (persisting the queued order) or drop the `queued` wording and require the agent to retry. Prefer persisting it and pointing at `activate_work_order`/`get_action_capacity`.

**Regression scenarios.** Positive: a capacity-bound transplant attempt leaves a queued order the agent can activate. Negative: the batch is still not consumed until the order binds.

### GHV6-23 - Low - Post-harvest line ids can collide after decommission/rebuild

**Evidence.** `src/farmbench/engine/postharvest.ts#buildPostharvestLine` sets `id: POST-<year>-<lines.length + 1>` and checks only for a duplicate kind. Once `decommissionPostharvestLine` is exposed (GHV6-07), removing line 1 of two and building again can reuse `POST-<year>-2`, colliding with the surviving line/structure id. `assertGreenhouseState`-style duplicate-id checks would then fail the tick.

**Impact.** Latent today because decommission is unregistered; becomes a state-corruption path as soon as GHV6-07 is fixed.

**Fix.** Allocate the id from a persisted high-water mark (like `nextSequenceAfter`) or scan both `lines` and `structures` for the next free suffix.

**Regression scenarios.** Positive: decommission + rebuild yields a unique id and the structure list stays unique. Negative: building the same kind twice is still refused `ALREADY_INSTALLED`.

### GHV6-18 - Low - `process_harvest_lot` reports `UNKNOWN_ID` for a zero-condition line

**Evidence.** `src/farmbench/engine/postharvest.ts#processHarvestLot`: `if (line === undefined || line.conditionPct <= 0) return { ok: false, code: 'UNKNOWN_ID' }`.

**Impact.** The line exists but is out of service; the agent is told its id is unknown and gets no repair path. Condition never decays today, so it is latent.

**Fix.** Return a distinct code (e.g. `LINE_OUT_OF_SERVICE`) with `enablingTool: 'repair_structure'` (or the line repair tool), and keep `UNKNOWN_ID` for a missing id.

**Regression scenarios.** Positive: a zero-condition line refuses with the service code and the tool. Negative: an unknown line id still returns `UNKNOWN_ID`.

### GHV6-24 - Low - Declared-but-unread arguments on persona tools

**Evidence.** `manage_greenhouse`'s exported schema declares `structure_id`, `lot_id`, `buffer`, `bufferPh`, `buffer_m`, `dairyStatus`, `frostPocketOffsetC`, `grainLotId`, `heatFactor`, `inputProductId`, `inventoryLotId`, `mineralLotId`, `permanent_vegetated_buffer_ft`, `proteinLotId`, `rate_card_id`, `read_back`, `seed_lot_id`, `sourceLotId` and `unitStructure`; the handler reads only `action`, `fieldId`, `mode`, `setpointC`, `targetHumidityPct`, `beneficialId`, `lotId`. `sell_direct` declares `delivery_slot`, `deliveryDay`, `deliveryDays` and `enforceDelivery`; the handler reads none of them (delivery standing is derived from persisted markers). The ignored-argument policy (`src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`) requires every declared argument to be honoured, echoed in `ignoredArgs`, or rejected.

**Impact.** An agent can believe a slot or buffer was applied when it was not. The policy's default migration tolerance keeps the call from being rejected.

**Fix.** Narrow the schemas to the real handler surface (the GHV6-01 fix does this by construction) or echo the unused keys in `ignoredArgs` on every result, as `manage_sprayer` does.

**Regression scenarios.** Positive: every declared key on `manage_greenhouse` and `sell_direct` is either read or returned in `ignoredArgs`. Negative: an unknown key still fails `additionalProperties: false`.

### GHV6-25 - Low - Direct-channel capacity and labour use the channel default unit

**Evidence.** `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` derives `saleUnit = channelSaleUnit(channel, crop)` (bushel default for crops with no declared unit) and keys the daily counter with it, while `quantity` is in the lot's unit (lb for pumpkin, cwt for potato). `directLabourCostCents` also multiplies `labour_minutes_per_unit` by that quantity. `direct_csa` declares no `capacity_unit` or `unit_by_crop` for pumpkin/potato/dry bean.

**Impact.** A 600-unit capacity is spent by 600 lb rather than 600 bu, and packing labour is charged per lb against a per-bushel rate. The direction of the error depends on the crop; the counter and the receipt disagree with the catalog unit.

**Fix.** Resolve the counter/labour unit from the lot's unit when the channel does not declare one (and publish the resolved unit), or declare `unit_by_crop` for every accepted crop.

**Regression scenarios.** Positive: the capacity counter and the receipt unit equal the lot unit for an undeclared channel, and two sales of the same crop from different units don't share a bucket wrongly. Negative: a declared bunch channel still counts bunches.
