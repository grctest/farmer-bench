# Findings and fixes - ration and FCR

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 0, Medium 4, Low 4.**

RF-03 is preserved from the prior run and re-verified.

---

## RF-08 (Medium) - The "seven-day transition" is a caller declaration that waives the acidosis penalty

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (`678-696`, stamp `983-988`), `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (`460-472`), consumed `src/farmbench/engine/livestock-husbandry.ts:365-380`.
- Why: a ration change is instantaneous. `transitionDays >= 7` only avoids stamping `lastRationChange`, so the 0.6 health/day acidosis window never opens; there is no staged blend, no delayed change and no per-day cost during the claimed transition. A caller can switch abruptly for free by declaring seven days.
- Fix: persist a transition plan (`fromComponents`, `toComponents`, `startedDay`, `days`) on `feedLot` and apply the blend/penalty over the declared window, or delete `transitionDays` and always stamp the change (the penalty then runs its 7 days).
- Positive regression: declaring `transitionDays: 7` after a full component swap keeps the acidosis window active for the days the blend is incomplete.
- Negative regression: an unchanged ration never stamps a change regardless of `transitionDays`.

## RF-09 (Medium) - The paid water test stores caller-declared nitrate and salinity as measured quality

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` test branch (`2152-2240`).
- Why: the test charges `WATER_TEST_FEE_CENTS` but reads `nitratePpm` (default 12) and `salinityPpt` (default 0.4) from the caller, and `heated` too. The agent can declare perfect water (`nitratePpm: 0, salinityPpt: 0`) for a fee, and declare heated troughs without paying for heat (`thaw` charges). `waterQualityFromTest` then drives intake/health and the freeze fraction.
- Fix: derive quality from persisted water-source/sensor state (or a seeded lab draw keyed on source and day) and treat caller values as ignored/echoed; require `thaw` (or a heater purchase) to set `heated`.
- Positive regression: a caller claiming 0 ppm still gets the persisted source reading, and `heated` only follows a paid thaw/heater.
- Negative regression: the fee still posts once and the SAFE/UNSAFE lab result still reflects the stored quality.

## RF-10 (Medium) - Multi-component feeds count components debited zero kilograms

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` share loop (`859-891`).
- Why: with `quantityKg < components.length`, `floor(q/n)` is 0 and the remainder gives 1 kg only to the first components; the rest are still added to `debits` with 0 kg, still resolved to a lot, and they remain in `feedLot.components`, so `evaluateRation` treats the ration as complete even though those lines were never eaten. A token feed can sustain a "complete" ration card.
- Fix: refuse when `quantityKg < components.length` (or require each component's share >= 1 kg), or record only components whose debited kg is > 0 as fed.
- Positive regression: feeding 1 kg with 8 declared components is refused (or records one component), and the Night completeness reflects only components actually consumed.
- Negative regression: a 200 kg feed with 4 components still debits 50 kg each.

## RF-11 (Medium) - Feeding a TMR lot always looks like a ration change

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (`676-696`) versus the persisted mix write (`970-988`).
- Why: `priorLot.components` stores the persisted mix (hay/silage/grain/mineral, or the caller list), while the comparison set always includes the primary lot's product id (`tmr-ration`). `tmr-ration` is never in the prior list, so every TMR feed counts as changed and stamps the acidosis window whenever `transitionDays < 7`, even when the mix is identical day after day.
- Fix: compare against `rationComponents` (the value that is persisted) rather than `components`, and compare only after normalizing both lists.
- Positive regression: feeding the same TMR mix twice in a row does not stamp a new change.
- Negative regression: swapping silage for hay still stamps the change.

## RF-03 (Low, prior) - Feed-hazard recognition is thin

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` (`346-365`), `#feedHazardFromCatalog` (`367-382`).
- Why: only `mineral-mix` and `sheep-mineral` carry composition/hazard profiles; every other shipped feed SKU falls back to the generic forbidden/abrupt/cross-use branches, so a contaminated ration can only be caught by the lot assay or a caller mold label.
- Fix: add catalog composition profiles (copper, mycotoxin sensitivity, species scope) for each shipped feed SKU, or route the hazard through the catalog product data rather than a hand table.
- Positive regression: feeding a high-copper feed to sheep flags `COPPER_TOXICITY` without relying on the `mineral-mix` literal.
- Negative regression: a clean ration-card feed still returns `code: null`.

## RF-12 (Low) - A declared feed phase can only hurt

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts:797-802,833-841`; `src/farmbench/engine/livestock-husbandry.ts:344-364`; `cattlePhaseGainFactor`.
- Why: the phase label is stored and penalized at Night when it disagrees with the age-derived phase; a correct label earns no bonus and an omitted label is never penalized (`feedLot.phase !== undefined` gate). The optimal move is to never declare a phase, so the "phased mixes" mechanic is a pure downside.
- Fix: give a correct phase a positive effect (or make the phase derive from the fed SKUs, like the broiler check) and penalize only a wrong bin, not a missing label.
- Positive regression: a correct phase yields the full gain and a wrong one is discounted.
- Negative regression: omitting the phase is neutral rather than optimal.

## RF-13 (Low) - `mix_tmr` has no livestock prerequisite while stamping a dairy herd

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/inputs.ts:607-615`, herd stamp `1135-1188`.
- Why: the tool can run with no livestock at all, creating a TMR lot and resolving a target dairy herd as optional; the prompt's contract describes it as livestock-gated. It is really equipment-gated (a serviceable `tmr_mixer`).
- Fix: either declare `prerequisite: 'livestock'` (and require a herd) or document it as an equipment-only mixing tool that optionally stamps a herd.
- Positive regression: mixing without a herd either is refused or returns no herd stamp, per the chosen contract.
- Negative regression: mixing with a dairy herd still stamps the 7-day top-dress.

## RF-14 (Low) - `manage_livestock` provider schema drops `phase`, `rationPolicy`, `allowHazard` and `allowIncompleteRation`

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/livestock.ts:88-101`; `mutationToolArgKeys` (`registry.ts:347-368`).
- Why: these keys are not named in the description, so the provider-visible schema omits them while the dispatch schema accepts them. The safe opt-ins and the phase label are therefore inexpressible for a schema-conforming caller (the defaults are the safe ones, so this is friction rather than a hazard).
- Fix: add a hand-written schema or describe the keys in the tool description.
- Positive regression: `exportToolSchemas()` declares them and a call with `phase: 'grower'` validates.
- Negative regression: unknown keys are still rejected.

## RF-15 (Low) - `mix_tmr`'s response reports an unwrapped top-dress day

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/inputs.ts:1145-1156` (state writes the wrapped day plus a year) versus `:1188` (response data returns the raw `untilDay`).
- Why: late in the year `clock.day + 7 > 365`, so the persisted `fedTMRUntilDay` wraps to the next year while the response reports a day above 365 with no year, so the agent cannot tell when the dairy top-dress really expires.
- Fix: return the same `{fedTMRUntilYear, fedTMRUntilDay}` pair the state persists (one helper used by both).
- Positive regression: a day-360 mix reports day 2 of the next year in both state and response.
- Negative regression: a mid-year stamp is identical in state and response.
