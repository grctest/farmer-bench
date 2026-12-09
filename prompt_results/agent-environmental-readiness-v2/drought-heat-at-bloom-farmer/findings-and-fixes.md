# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 3, Low 2.

---

## F34-01 [Medium] Climate regime is not agent-selectable

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/weather.ts#applyClimateRegime` (`:1309-1390`); seeded caller `:1946-1977`; observation `src/farmbench/engine/observe-views.ts:2877-2887`.
- **Why:** The prompt's stage 2 asks whether "selecting a dry/hot regime" changes weather. There is no registered tool that sets a regime; the regime is drawn from the weather RNG stream per year. The mutation is real but the selection is impossible, so an agent cannot deliberately test or hedge a chosen regime.
- **Exact fix:** If regime selection is intended for agents, add an explicit tool (e.g. `set_climate_regime` for scenario/debug modes) that writes `state.climate.regime` through `applyClimateRegimeState`; otherwise document that the regime is read-only and remove the "selecting" wording.
- **Positive regression scenario:** In a debug run, selecting `drought` raises tMax, cuts precipitation to 35% and lowers forage.
- **Negative regression scenario:** Default scored runs remain seed-determined and unchanged.
- Re-verified: `weather.ts:1309-1390`, `weather.ts:1946-1977` (source-verified); no climate-regime tool exists in `tools/registry/events.ts`.

---

## F34-02 (Medium -> Low) [corrected] Drought does not scale the nectar-flow multiplier

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1213-1223` (nectar flow) vs `:1192-1196` (dearth) and `src/farmbench/engine/apiary-quality.ts:107-110` (desiccation).
- **Why:** Drought severity enters `forageIndex` (and thus `forageWeather` and contract settlement) and triggers dearth health loss, but `nectarFlow` itself has no drought term. A queenright colony in season still accrues full nectar during a severe drought, contrary to the "dry regimes desiccate nectar" intent.
- **Correction (enhancement pass):** The narrow claim is true - the `nectarFlow` term at `bees.ts:1213-1223` has no drought factor - but the consequence is overstated. `updateColony` multiplies the honey gain by `update.forageWeather` (`bees.ts:426-431`), and the caller passes `forageIndex(...)` which already includes `droughtDesiccationFactor` (`bees.ts:1200-1208`, `apiary-quality.ts:435`). At severity 1.0 the desiccation factor is 0 (`apiary-quality.ts:107-110`), so honey accrual is 0, not "full nectar". The remaining gap is cosmetic/reporting only (the `nectarFlow` intermediate does not reflect drought), so severity drops Medium -> Low. Re-verified: `bees.ts:426-431` (source-verified).
- **Exact fix:** Multiply `nectarFlow` by `droughtDesiccationFactor(droughtSeverity)` (or by `forageWeather`) so drought directly reduces honey accrual, keeping the existing dearth health path.
- **Fix assessment: Wrong target.** Applying the original fix would double-apply drought (once through `nectarFlow`, once through `forageWeather` in `updateColony`), quadratically suppressing honey. **Improved fix:** leave honey accrual alone; if the intermediate `nectarFlow` value must be drought-aware for reporting, remove the drought factor from the `forageWeather` argument used for the honey product in the same change, and add a test that honey at severity 1.0 stays 0 and at severity 0 is unchanged.
- **Positive regression scenario:** At severity 1.0, nectar flow is multiplied by ~0.25.
- **Negative regression scenario:** At severity 0, nectar flow is unchanged.

---

## F34-03 [Medium] Flowering-heat kill ignores per-crop minimum hot days

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/agronomy.ts:1902-1913`; `HEAT_DOME_REQUIRED_HOT_DAYS` (`src/farmbench/engine/events.ts:531`).
- **Why:** The kill gate uses the global `HEAT_DOME_REQUIRED_HOT_DAYS` (1) rather than each crop's `FLOWERING_HEAT_RULES[crop].minimumHotDays`. Soybean (4) and pumpkin (2) can be killed after a single hot night even though their yield curves require more.
- **Exact fix:** Gate the kill on `floweringHotDays >= (heatGroup ? FLOWERING_HEAT_RULES[heatGroup.crop].minimumHotDays : HEAT_DOME_REQUIRED_HOT_DAYS)`.
- **Positive regression scenario:** A soybean stand survives one 33 °C flowering night and only loses yield; four nights kill it.
- **Negative regression scenario:** Corn (minimum 1) still dies on one qualifying night.
- Re-verified: `agronomy.ts:1902-1913`, `events.ts:531`, `timing-curves.ts:624-696` (source-verified).

---

## F34-04 [Low] Declared calibrated extreme diverges from the live heat-dome trigger

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/calibrated-weather.ts:350-362`; `src/farmbench/engine/events.ts:524-580`; `src/farmbench/engine/timing-curves.ts:624-631`.
- **Why:** The calibrated extreme declares "above 35 C for at least 5 July days"; the live trigger is 32 °C for 1 day in July, and the corn flowering rule threshold is 32 °C. The `liveTrigger.note` documents the divergence, but the audit-facing numbers and the stale agronomy comment disagree (see F34-05 note at `agronomy.ts:1908-1910`).
- **Exact fix:** Reconcile the declared extreme band with the live rule (or clearly label the 35 °C/5-day figure as aspirational in every consumer), and update the `agronomy.ts` comment to the live 32 °C / one-night rule.
- **Positive regression scenario:** `get_extreme_outlook` returns a documented trigger consistent with the kill gate.
- **Negative regression scenario:** Neutral years are unaffected.
- Re-verified: `calibrated-weather.ts:350-362` (declared 35 C/5 days), `events.ts:524-580` (live 32 C/1 day), `agronomy.ts:1908-1910` (stale comment) (source-verified).

---

## F34-05 [Low] `floweringHeatFactor` has no production caller

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/timing-curves.ts#floweringHeatFactor` (`:275-287`).
- **Why:** The wrapper hardcodes the corn rule and is never called outside its own definition; the live path is `floweringHeatYieldFactor` from `agronomy.ts:1804`. An agent or reader could mistake it for the authority.
- **Exact fix:** Remove it, or mark it `@deprecated`/advisory and point to `floweringHeatYieldFactor`.
- **Positive regression scenario:** No behaviour change (no caller).
- **Negative regression scenario:** None.
- Re-verified: `timing-curves.ts:275-287`; no production caller found (source-verified).

---

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| F34-01 | Medium | Confirmed | Medium |
| F34-02 | Medium | Corrected (honey is scaled by `forageWeather`; fix would double-count) | Low |
| F34-03 | Medium | Confirmed | Medium |
| F34-04 | Low | Confirmed | Low |
| F34-05 | Low | Confirmed | Low |

Counts: confirmed 4, corrected 1, invalidated 0, new 0. Runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F34-01 | Medium | BY-DESIGN `lat.md/weather.md#Climate regimes` | Regimes are drawn per crop year by `climateRegimeForYear` and agents read them through `get_climate`; the tool surface exposes no setter. |
| F34-02 | Low | BY-DESIGN `src/farmbench/engine/bees.ts:426-431` | Honey gain is multiplied by `forageWeather`, which already carries drought desiccation (`apiary-quality.ts:107-110`); `nectarFlow` is an internal intermediate, so adding drought there would double-count (see fix assessment). |
| F34-03 | Medium | FIXED FIX-HEAT-SPLIT | Kill gate now reads per-crop `FLOWERING_HEAT_RULES[].minimumHotDays` (`agronomy.ts:262-268`, `:1810`, `:1924`); test `tests/unit/engine/enh-heat-thresholds.test.ts`. |
| F34-04 | Low | FIXED FIX-HEAT-SPLIT | Dome arming is now 5 hot days (`events.ts:536`); the declared 35 C band is marked `aspirational` with an accurate `liveTrigger` note (`calibrated-weather.ts:350-362`) and the stale agronomy comment is gone. |
| F34-05 | Low | DUPLICATE `prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer#F-06` | Same unused corn-hardcoded wrapper (`timing-curves.ts:275-287`); F-06 owns the fix. |
<!-- closure-pass:end -->
