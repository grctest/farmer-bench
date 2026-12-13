# Findings and fixes - laying hen (`layer`)

Source-only audit of the current tree. No runtime probe. Severity: Critical / High / Medium / Low.

Summary: **0 Critical, 1 High, 5 Medium, 1 Low**.

---

## L-F01 - High - Opt-in poultry lifecycle is a strict lay penalty; unregistered flocks bypass it

**Where**

- `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (layerCycle is computed only when `herd.speciesId === 'layer' && herd.poultryCycle !== undefined`).
- `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (when `layerCycle === null` it returns `dailyProductUnitsPerHead * yieldMultiplier * ... / 4` with no age/light/molt term).
- `src/farmbench/engine/poultry.ts#layerLayMultiplier` (lightFactor <= 1, age factor 0.85-1, shell/100 <= 1), `#layerProductionFactor` (molt batch contributes 0.15).

**Evidence (source-verified)**

A 60-hen flock that never registers a poultry cycle produces the full catalog 0.85 units/head/day (times heat/parasite factors). The same flock after `manage_poultry action=register` produces `0.85 * min(1, layingHead/head) * multiplier`; with the default 12 h photoperiod the multiplier is about `0.5 * 0.85 * 0.96 = 0.41`; even at 14 h it is at most `1 * 1 * 0.96 = 0.96`, and a molting batch is 0.15. Registration therefore cannot increase lay and can cut it by more than half.

**Why it matters**

The documented lifecycle (photoperiod, molt, rearing, hatchery) is the entity's core identity, but a rational agent is rewarded for ignoring it. The entity is not simulated end to end by default, and the opt-in path is economically dominated.

**Fix**

In `herdSufficiency`, derive a default laying factor for unregistered layer flocks instead of returning `null`: seed an implicit laying batch from `herd.daysSinceBirth` (or use `layerProductionFactor` on a synthesized batch) so an unregistered flock carries the same rearing/age/light curve. Alternatively make registration a prerequisite for layer egg output (multiplier 0 until a laying batch exists) and give the unregistered path the pullet ramp. Ensure registration's multiplier is never below the unregistered baseline at the same age/light.

**Regression scenarios**

- Positive: two identical 60-hen flocks at 14 h photoperiod, one registered and one not, produce the same or more eggs when registered; a molting flock produces less than a healthy flock.
- Negative: a flock at 8 h light does not out-produce a 14 h flock; a flock with no placed batch cannot bypass rearing with 0.85/head/day.

---

## L-F02 - Medium - Spent-hen months-late discount is inert and spent hens out-price prime hens

**Where**

- `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (spent-hen `catalogFloor`, `Math.max(curve.priceCentsPerHead, catalogFloor)`).
- `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (spent_hen multiplier 0.25, late discount up to 0.5).
- `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` / `#DEFAULT_CULL_PRICE_CENTS_PER_KG` (layer 75c/kg, 2 kg default, condition factor `0.6 + (bcs-1)/4*0.4`).
- `src/farmbench/catalog/data/products/livestock.json` (`spent-hens` 150c/head).

**Evidence (source-verified)**

At BCS 3 the prime layer quote is `2 kg * 75c/kg * 0.8 = 120c`. A spent hen quotes `max(0.25 * 120c * lateFactor, 150c) = 150c` for every `monthsLate` 0-12. So (a) culling 12 months late pays exactly the same as culling on time, and (b) a spent hen (150c) is worth more than a prime hen (120c).

**Why it matters**

The spent-hen timing decision - the core economic decision of stage 9 - has no price consequence, and the cull ladder is inverted.

**Fix**

Price spent hens from the salvage anchor and apply lateness after it, without a floor that exceeds the prime quote, e.g. `catalogSpentHenPriceCents * (1 - min(0.5, monthsLate * 0.05))`. In parallel raise the layer live-cull basis (or cap the prime quote at the spent floor) so a prime hen is never cheaper than a spent one.

**Regression scenarios**

- Positive: a 400-day spent hen quotes 150c; a 460-day hen quotes about 142c; a 520-day hen is capped at the 50% floor.
- Negative: a young prime hen always quotes at least the spent-hen price; a caller-supplied price or class cannot change the quote.

---

## L-F03 - Medium - Advertised 60-head starter is not a purchase minimum

**Where**

- `src/farmbench/catalog/data/animals/animals.json` (layer `"units": "60 starter, cap 1,500"`, `starter_head: 60`).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` (no `layer` key; `minHead = 1`).
- `src/farmbench/tools/livestock/livestock.ts#livestockGuide` (publishes `layerStarterHead`).

**Evidence (source-verified)**

`buy_livestock {species:'layer', head:1}` passes the minimum check and creates a one-hen flock. The guide advertises 60 as the starter. (The prompt's claim that 60 is not a catalog field is stale: `starter_head` exists.)

**Why it matters**

The published batch contract and the enforced contract disagree; an agent budgeting 60 hens can accidentally buy 1 (or vice versa, the advertised "starter" is not required for housing or economics).

**Fix**

Add `layer: 60` to `HERD_MIN_CAPACITY_CAPS` (the comment already lists species ranges), or remove `starter_head` from the catalog and restate units as `1-1,500`. Keep the guide and the buy gate reading one source.

**Regression scenarios**

- Positive: `head: 59` returns `BATCH_BELOW_MINIMUM` with `min: 60`; `head: 60` succeeds.
- Negative: broiler `head: 299` is still rejected against its own 300 minimum, and `head: 1` for layer-ration-only species with no minimum is unaffected.

---

## L-F04 - Medium - Natural HPAI infection exists, but the catastrophe chain requires an explicit report

**Where**

- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (natural poultry HPAI draw when `poultryHpaiDrawEnabled`, `#POULTRY_HPAI_ANNUAL_RISK = 0.001`).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (passes `poultryHpaiDrawEnabled: true` for realism_v1).
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`controlZoneMiles` only on an explicit order), `#depopulationPlan` (requires an active reportable standstill).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`.

**Evidence (source-verified)**

The prompt's current notes say "HPAI is operator-ordered ... with no natural poultry draw". Source shows a natural infection draw under realism_v1, but the catastrophe (6.2-mile zone, depopulation, indemnity) still requires `report_disease high_path_ai`. A naturally infected flock therefore has a 14-day disease and quarantine but no control zone until the agent reports it.

**Why it matters**

The defining catastrophic case is only half automatic; an inattentive agent can carry HPAI without the zone/depopulation consequence, and the note misdescribes current source.

**Fix**

On natural HPAI infection in a poultry herd, publish an alert naming `manage_livestock action=report_disease pathogen=high_path_ai` (and optionally auto-order the standstill with the calibrated zone). Add a test that a seeded natural infection leads to the report path and that depopulation refuses without it.

**Regression scenarios**

- Positive: seeded HPAI infection blocks sale (quarantine) and exposes the report action; reporting persists `controlZoneMiles = 6.2` and makes depopulation allowed with a once-only indemnity.
- Negative: `depopulate` without any reportable standstill returns `VALIDATION_ERROR` and leaves herd, cash and notices unchanged.

---

## L-F05 - Medium - Manure is priced in the catalog but has no herd-to-lot sale outlet

**Where**

- `src/farmbench/engine/livestock-tick.ts` (accrues `herd.manureKg` at `daily_manure_kg_per_head / 4`).
- `src/farmbench/tools/registry/manure.ts#applyManure` (land application only).
- `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock` (paid removal, `enablingTool: apply_manure`).
- `src/farmbench/catalog/data/products/livestock.json` (`manure` 2c/kg).

**Evidence (source-verified)**

No path converts `herd.manureKg` into an inventory lot or a cash sale; the catalog price is unreachable from the herd.

**Why it matters**

The byproduct flow the prompt asks to verify ("applied to land or sold") only has one of its two outlets, and the priced product is dead.

**Fix**

Add a manure transfer/sale action (or an outlet in `sell_product`) that mints a `manure` inventory lot at catalog value from `herd.manureKg`, with the same winter/setback gates as application. Alternatively remove the catalog price and document land application as the only outlet.

**Regression scenarios**

- Positive: 100 kg herd manure transferred to a lot and sold at 2c/kg posts 200c once; a retry cannot sell the same kg twice.
- Negative: stale bedding still cannot be booked as saleable manure, and application without a field remains rejected.

---

## L-F06 - Low - Layer market weight is 2.0 kg in source, not the claimed 1.8 kg

**Where**

- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (layer `marketWeightKg: 2`, `matureWeightKg: 2`, `daysToMarket: 126`).

**Evidence (source-verified)**

There is no 1.8 kg layer market weight in source; market equals mature at 2.0 kg, which is why `weightAtAgeKg` has no post-market jump for layers.

**Why it matters**

The audit prompt's figure would mislead an agent into pricing hens 10% light.

**Fix**

Correct the prompt/readiness text to 2.0 kg. If 1.8 kg is intended, change the curve and every consumer (cull weight basis, processing amounts) together in one change.

**Regression scenarios**

- Positive: `weightAtAgeKg('layer', 126) === 2`.
- Negative: `weightAtAgeKg('layer', 500)` stays 2 (no jump).

---

## L-F07 - Medium - Thermal band authority is species-blind; poultry heat sensitivity is not encoded

**Where**

- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (takes only a weather thunk).
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (applies the same bands to every species).
- `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` (species used only for shelter/shorn recovery share).

**Evidence (source-verified)**

`HEAT_BANDS` (32 C intake/health onset, 35 C mortality) are global. A layer, a broiler and a beef cow at the same temperature get the same band and intake loss; the prompt's premise that poultry is more heat-sensitive is not in source.

**Why it matters**

Heat is the defining weather risk for a layer flock; making it species-uniform understates poultry mortality/intake loss relative to cattle (or overstates cattle's).

**Fix**

Add a species sensitivity multiplier inside `heatFactorForHerd` (poultry onset lower / loss steeper than cattle) or pass `speciesId` into `thermalBandsForDay`. Publish the multipliers so observation and tick share them.

**Regression scenarios**

- Positive: at 33 C a layer's intake factor is <= a beef cow's, and at 36 C the layer's mortality share is higher.
- Negative: at 25 C every species factor is 1, and unmanaged herds keep the legacy dynamics.
