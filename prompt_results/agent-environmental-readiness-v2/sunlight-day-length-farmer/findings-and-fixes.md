# Findings and fixes

Severity-ranked, source-only findings for the sunlight/day-length lens. No runtime
probe was run.

---

## L-1 - [Critical] Winter wheat cannot mature inside the 365-day scored year

**Where:** `src/farmbench/catalog/data/crops/winter_wheat.json` (planting window Aug
25-Oct 5, harvest window Jul 5-20 with `year_offset: 1`, GDD target 1650) plus
`src/farmbench/engine/phenology.ts#stageForStandGdd` and
`src/farmbench/engine/agronomy.ts#quarterlyCropGdd`.

**What happens:** Winter wheat is the only crop with `vernalization_included: true`,
so it is the only crop that exercises the vernalization and photoperiod gates. A run
starts Jan 1 and ends Dec 31. Planting happens in the fall of the run year; harvest is
scheduled for July of the following year. The stand can never reach `mature` before the
year ends, so the light-gated cycle never yields revenue. There is also no
light-driven counterfactual test proving what the gate is worth.

**Exact fix (choose one, in order of preference):**

1. Add a benchmark-mode spring-plantable vernalizing cereal (or allow winter wheat to
   be spring-planted in the benchmark ruleset) whose harvest window is inside the same
   year, so the gate can complete and be scored.
2. If the two-year cycle is intentional, score winter crops over a two-year horizon and
   say so in the run configuration, rather than silently ending the run before harvest.
3. Add a counterfactual test in `tests/unit/engine/` that runs the same seed with
   `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0` (day-neutral) and asserts a different
   flowering day and GDD trajectory.

**Positive regression scenario:** a vernalizing crop planted in-window reaches
`mature`, is harvestable, and its harvest day moves when the photoperiod sensitivity
is changed.

**Negative regression scenario:** a day-neutral crop's harvest day is unchanged when
photoperiod sensitivity is changed, proving the gate is scoped.

---

## L-2 - [High] Solar GDD scaling is passed only for long-day stands

**Where:** `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` call site (passes
`{ seed, solarMj: weather.solarMj }` only when
`#photoperiodResponseClassForStand(...) === 'long_day'`), with
`#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` (long_day 0.15, day_neutral 0.1) and
`src/farmbench/engine/phenology.ts#solarGddModifier`.

**What happens:** `cropSolarForDay` accepts any response class, and a day-neutral
sensitivity is published, but no day-neutral stand ever receives a solar input. Solar
radiation therefore paces only winter wheat, which cannot be harvested in-year (L-1).
For every harvestable crop, development is temperature-only.

**Exact fix:** In `quarterlyCropGdd`, always build the solar input from the realized
daily solar (`{ seed, solarMj: weather.solarMj }`), and keep only the vernalization and
photoperiod gates conditional on `long_day`. `cropSolarForDay` already selects the
class sensitivity. If the current behavior is intentional, delete the `day_neutral`
sensitivity entry and document solar as winter-wheat-only so the capability is not
advertised as general.

**Positive regression scenario:** corn on a fixed seed with solar halved accumulates
at most 10% less GDD (day_neutral sensitivity 0.1), and winter wheat is unchanged.

**Negative regression scenario:** a stand with zero solar input still accrues thermal
GDD (the modifier floors at 1 - sensitivity, never zero).

---

## L-3 - [Medium] Observation publishes winter-wheat vernalization/photoperiod numbers for every crop

**Where:** `src/farmbench/engine/observe-views.ts` field blocks: `vernalizationFraction`
uses `WINTER_WHEAT_CHILLING_HOURS`, and `photoperiodFactor` uses
`WINTER_WHEAT_CRITICAL_DAY_HOURS` / `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY` regardless of
crop.

**What happens:** A day-neutral crop (most of the catalog) shows a vernalization
fraction and a photoperiod factor that no engine path applies to it
(`quarterlyCropGdd` gates them on `long_day`). An agent can plan around a response that
does not exist.

**Exact fix:** Gate both fields on the stand's response class
(`photoperiodResponseClassForStand`), or publish them with
`applied: false` plus the reason, and use the crop's own requirement when one exists
instead of the winter-wheat constant.

**Positive regression scenario:** winter wheat shows a fraction and factor that match
the applied GDD scaling; corn shows no photoperiod field (or `applied: false`).

**Negative regression scenario:** a day-neutral crop's GDD is bit-identical with and
without the published factors.

---

## L-4 - [Medium] `get_climate` exposes no day length, solar, GDD or base temperature

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#getClimate`.

**What happens:** The prompt's orientation stage names `get_climate`, but the tool
returns only the regime, history and catalog definition. The light facts exist in the
observation (`observe-views.ts`) and forecast tools, not here, so an agent that trusts
the tool name is blind to its whole edge.

**Exact fix:** Add a `growingConditions` block to `getClimate` (or add a
`get_growing_conditions` read) with `dayLengthHours`, `latitudeDeg`, `solarMjToday`,
`solarAnchorGapMj`, and per-stand `baseTempC`/`upperTempC`/`gddFraction`/
`photoperiodApplied`. It is a read-only projection; no state change.

**Positive regression scenario:** `get_climate` on a fixed seed returns the same
`dayLengthHours` as `dayLengthHours(clock.day, AMES_ANCHOR.latitudeDeg)` and the same
`solarMjToday` as the weather view.

**Negative regression scenario:** an empty farm returns the climate fields with no
stand rows and does not throw.

---

## L-5 - [Low-Medium] `photoperiodFactor` ceiling differs by call site

**Where:** `src/farmbench/engine/phenology.ts#effectiveGddForDay` (`allowCeiling`),
`src/farmbench/engine/agronomy.ts#quarterlyCropGdd` (ceiling only when solar is
present), `src/farmbench/engine/crop-zones.ts` (no ceiling), and the observation read
(no ceiling).

**What happens:** The same helper can return a factor above 1 or be capped at 1 for
the same day length. The observed number can therefore disagree with the applied one.

**Exact fix:** Make `allowCeiling` a required, explicit argument at each call site,
and publish the applied factor (not a recomputed one) in the field block.

**Positive regression scenario:** the observation's `photoperiodFactor` equals the
factor multiplied into GDD for that stand and day.

**Negative regression scenario:** with the ceiling disabled, a 15-hour day returns exactly 1.

---

## L-6 - [Low] Two constants for one chilling requirement

**Where:** `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` and
`src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS`.

**What happens:** Both are 600 today. A future change to one silently changes field
status but not the gate (or vice versa).

**Exact fix:** Have `agronomy.ts` re-export the phenology constant (like it already
re-exports the photoperiod constants) instead of deriving its own.

**Positive regression scenario:** changing the phenology constant changes the gate, the
observation fraction and the zoned path together.

**Negative regression scenario:** no behavior change at the current value.
