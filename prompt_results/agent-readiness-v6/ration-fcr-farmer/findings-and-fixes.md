# Findings and fixes — ration-and-FCR farmer

Source-derived against current source. No runtime test or dispatcher probe was executed; a source-only audit may establish a defect but cannot claim runtime success. Findings are ranked Critical / High / Medium / Low per the prompt rubric.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| RF-N1 | **High** | `waterAction=test` accepts caller `heated` and caller lab values, bypassing the paid `thaw` path and forging persisted water quality | Open (new) |
| RF-03 | **Low** | Feed-hazard recognition is thin: only two feed SKUs carry composition profiles | Open (carried, re-verified) |

No Critical or Medium findings were established. Technical support is **Partially functional**; economic viability **Not verifiable**.

---

## RF-N1 — High — Caller-forged water heat and lab results in `manage_livestock action=water waterAction=test`

### Evidence

- **source-verified.** `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`, `test` branch (L2178-2204):
  - `const heated = input['heated'] === true;` — no heater asset, no paid action, no water-system requirement beyond the general working-system check.
  - `const nitratePpm = numberArg(input, 'nitratePpm', 12);` and `const salinityPpt = numberArg(input, 'salinityPpt', 0.4);` — caller declares the lab result.
  - `qualityScore = waterQualityFromTest(nitratePpm, salinityPpt)`; `frozenFraction = waterFreezeFraction(tMinC, heated)` — both written to `herd.waterQuality` (L2193-2204).
  - Only `[costCents, hours]` are echoed as ignored for `test` (L2151); `heated`, `nitratePpm`, `salinityPpt` are honoured.
- **source-verified.** The paid alternative `waterAction=thaw` (same file L2291-2356) posts `WATER_THAW_CENTS_PER_HOUR × hours` to `utilities`/`cash` and persists the *identical* `waterQuality.heated = true`, `frozenFraction = 0`. A `test` call can therefore obtain the same permanent freeze immunity for only `WATER_TEST_FEE_CENTS`, skipping the thaw charge.
- **source-verified.** `heated` is advertised in the provider schema for `manage_livestock`/`manage_water` (`input-schema-fallbacks.ts#ENV_READINESS_HANDLER_ARG_KEYS` L812 → `COMMON_TOOL_ARG_KEYS`; `BOOLEAN_TOOL_ARGS` L1430). `nitratePpm`/`salinityPpt` are advertised via `WATER_ACTION_ARG_KEYS` L26-35 merged for both names at L314-324.
- **source-verified.** The forged fields are live settlement inputs, not just display: `herdDiscipline` freeze watch (`livestock-husbandry.ts` L497-506), `waterAvailabilityForHerd` (`livestock-tick-helpers.ts` L183), `conditionDrift`/`dailyMortality` sufficiency legs (`livestock-reserves.ts` L136/L194 via `livestock.ts#updateLivestock` L303-313). Thus caller labels change production, condition and mortality.
- **source-verified.** `get_winter_ration` already derives `waterHeated` from persisted state via `effectiveWaterHeated` (`field-work.ts` L1878-1882), and the water-fill path (`water-operations.ts#waterSystemStatus`, `livestock-husbandry.ts#stockWaterOutage`) derives source availability from state — the trust gap is isolated to the `test` branch.

### Impact

Violates the "no caller-forged values" reachability gate and the "settlement consumes persisted truth rather than caller labels" effectiveness gate. An agent can (a) avoid the published thaw cost while keeping freeze immunity, and (b) declare a clean nitrate/salinity result for a contaminated supply, lifting water sufficiency and avoiding condition/mortality penalties without treating the water. A correct, honest agent is not required to exploit this, but the benchmark cannot distinguish a legitimately clean well from a declared one.

### Exact fix

In `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`, `test` branch (L2178-2204):

1. Derive the test result from state/seed instead of caller arguments: compute `nitratePpm`/`salinityPpt` from a seeded draw keyed by `(seed, waterSystem.id, yearIndex, day)` on a dedicated RNG stream (mirroring `weatherForRunDay` / `dailyWeather` usage at L2182-2188), or read a persisted water-source quality seam. Do not use `numberArg(input,'nitratePpm'|'salinityPpt')` as the assay truth.
2. Echo any caller-supplied `nitratePpm`/`salinityPpt`/`tMinC` in `ignoredArgs` (add them to the `ignoredTestArgs` list at L2151).
3. Do not accept `heated` on `test`. Either reject `heated:true` with `VALIDATION_ERROR` and `enablingTool: 'manage_livestock action=thaw'`, or echo it in `ignoredArgs` and leave `waterQuality.heated` unchanged. The only writers of `heated:true` should be the paid `thaw` action (L2330) and a validated heater-asset path (e.g. `repair_infrastructure_asset` / installed heater structure).
4. Update the `manage_water` description (`livestock.ts` L189) and `lat.md/nutrient-herd-detail.md#Reserves and mortality` to state that test results are seed/state-derived and `heated` requires a paid thaw or installed heater.

### Regression scenarios

- **Positive (fix works):** on a day with `tMinC = -8`, call `manage_water waterAction=test` with `heated:true, nitratePpm:0, salinityPpt:0` and no installed heater → expect `heated` ignored/rejected, `waterQuality.heated` remains false, `frozenFraction > 0`, and no cash moved beyond the lab fee. Then call `manage_water waterAction=thaw` → expect the published `utilities` debit and `heated:true, frozenFraction:0`.
- **Negative (exploit must fail):** seed a contaminated well (high nitrate) and call `test` with `nitratePpm:0` → expect the state-derived high-nitrate result and a reduced `qualityScore`; verify subsequent Night condition/mortality reflect the contaminated supply, and that no `heated` flag was set. Attempt `test` with `heated:true` and confirm it cannot replace the paid `thaw` ledger posting.

---

## RF-03 — Low — Feed-hazard recognition is thin (only two SKUs carry composition profiles)

### Evidence

- **source-verified.** `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` (L330-349) contains only `mineral-mix` and `sheep-mineral`. `RATION_PRODUCTS` (L15-28) lists twelve SKUs; the other ten (`layer-ration`, `cattle-grain`, `soy-meal`, `fodder-roots`, `tmr-ration`, `hay`, `silage`, `broiler-starter`, `broiler-grower`, `broiler-finisher`) fall through `feedHazardFromCatalog` (L351-366) to the generic `abruptSwitch`/`SPECIES_CROSS_USE` branches of `assessFeedHazard` (L409-428).
- **source-verified.** `assessFeedHazard` is live at feed time (`registry-livestock.ts#feedLivestock` L720-725) and its `healthPenalty`/`valueFactor` are applied (L928-931), so the thin catalog makes most hazard detection coarse rather than absent.
- **committed-artifact / historical.** Prompt's "Current implementation notes" carry RF-03 as still open; re-derived from current source above.

### Impact

Materially misleading hazard granularity for a nutritionist persona skewers cross-use and switch risk for most feed SKUs; a moldy or cross-used grain/forage lot is detected only via the generic `moldRisk`/cross-use path, not a composition-aware profile. Localized helper/data drift, not a loop blocker.

### Exact fix

In `src/farmbench/engine/livestock-ration.ts`, extend `FEED_COMPOSITION_CATALOG` (L330) with a `FeedCompositionProfile` for every `RATION_PRODUCTS` entry, giving each `copperMgPerKg`, `speciesScope`, and an optional `hazard` where biologically appropriate (e.g. high-grain `cattle-grain`/`tmr-ration` grain-load acidosis note, `layer-ration` for ruminants cross-use, `broiler-*` phase scope). Update `feedHazardFromCatalog` (L351) to return a profile-based hazard for any species outside `speciesScope`, and centralize the sheep/copper rule through the catalog so the hard-coded `ration.forbidden` branch (L400-408) becomes a fallback rather than the sole authority. Keep `TMR_COMPONENTS`/`evaluateRation` authority unchanged.

### Regression scenarios

- **Positive:** feeding `cattle-grain` to sheep returns a profile-derived `COPPER_TOXICITY`/cross-use hazard with the published health penalty and value haircut; feeding `sheep-mineral` to sheep returns no hazard.
- **Negative:** an unknown/non-feed product still returns `code: null` from `assessFeedHazard` (no false-positive hazard), and a clean phase-correct `broiler-grower` at the right age stays hazard-free.

---

## Resolved since prior audit (re-verified in current source)

These were listed as resolved in the prompt's "Current implementation notes"; they were re-checked against current source and are **not** open findings:

- **RF-01 (resolved).** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (L513) debits each `consumedComponents` lot with integer shares (`Math.floor(quantityKg / components.length)` + remainder, L858-891) and rejects an uncovered component lot with `INSUFFICIENT_INVENTORY` (L879-887); `consumedComponents` is published (L1077).
- **RF-06 (resolved).** `mineralBalancingDose` (`livestock-nutrition.ts#mineralBalancingDose` L316) has a live caller in `registry-livestock-followups.ts` L754 (alongside `supplementMinerals` L747, `assessCopperPoisoning` L770, `applyCopperPoisoning` L777).
- **RF-07 (narrowed/resolved).** `assessBunkSpace` (`livestock-ration.ts#assessBunkSpace` L731) is consumed in `herdDiscipline` (`livestock-husbandry.ts` L509-521); `sizeWater` acts through `sizingShare` and a separate flat trough health penalty (husbandry L474-491), as described.
- **Coverage note.** `livestockSaleGate` has live callers in all six outlets listed in `stage-06-hazards.md`; `evaluateRation` reaches gain via `herdDiscipline` → `finalizeHerdTick`; `assertStateInvariants` runs on dispatch commit, tick and snapshot load.
