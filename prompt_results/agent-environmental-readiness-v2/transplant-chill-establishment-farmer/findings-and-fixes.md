# Findings and fixes — transplant chill establishment (re-run)

**Verdict: READY-WITH-GAPS.** The loop is exposed, reachable and mutating, and cold reaches stand
population → yield → NAV. The banked *establishment bonus* — the named subject of this lens — is
under-applied 100× on the default zoned path, the exported weather authority is dead, and no paired
cold/warm evidence exists.

**Evidence labels.** All findings below are **source-verified** in this checkout. **Runtime behavior
was not re-probed**: no tests, CI checks or fixed-seed dispatcher probe were run, per operator
constraint. Findings are derived from current `src/` and the non-test `lat.md` docs.

## Severity summary

| Severity | Count | IDs |
|---|---:|---|
| High | 1 | F1 |
| Medium-High | 1 | F2 |
| Medium | 3 | F3, F4, F6 |
| Low | 3 | F5, F7, F8 |

---

## F1 [High] Zoned hand-off applies the establishment bonus 100× too small

**Where.** `src/farmbench/tools/registry/crop-animal-expansion.ts#plant_transplants` (line 1045)
stamps `transplantBonusPct: destinationField.transplantBonusPct ?? 0` (a *fraction*, e.g. `0.02`)
onto `order.effectData`. `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (lines 850–858)
consumes it as a *percentage*: `seedQuality * (1 + transplantBonusPct / 100)` → `1.0002` instead of
`1.02`. Whole-field settlement instead routes the same fraction through
`src/farmbench/engine/yield.ts#establishmentBonusPct`, which adds it directly (2%).

**Why it matters.** `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` (lines 731–747)
gives opening fields zones, and `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
(lines 826–840) routes zoned fields to `createZonedPlantingWorkOrder`. So the *default* hand-off banks
essentially no establishment bonus; only the population leg of cold survives. This is the exact
"weather factor computed but not applied" class of seam the prompt flags, and it makes the lens's
headline mechanic unobservable in the main path.

**Exact fix.**
1. Pick one unit and enforce it at both ends. Preferred: keep `FieldState.transplantBonusPct` a
   fraction (invariant range `0..0.05` in
   `src/farmbench/engine/state/invariants-foundation.ts:93–94`), and change
   `crop-zone-commit.ts#applyZoneDECommit` line 857 to
   `seedQuality * (1 + transplantBonusPct)` with a 4-decimal round and a `[0, 0.05]` clamp.
   Alternatively, stamp `transplantBonusPct: (destinationField.transplantBonusPct ?? 0) * 100` at
   `crop-animal-expansion.ts:1045` and document `effectData.transplantBonusPct` as percent.
2. Do not change `yield.ts#establishmentBonusPct` or the profile constants in
   `transplants.ts#TRANSPLANT_CROPS` to compensate — they are already consistent in fractional units.
3. Add a parity assertion that a `(health, nightMinC)` pair produces the same per-acre
   `yieldPotentialPerAcre` through `#applyPlantCompletion` and `#applyZoneDECommit`.

---

## F2 [Medium-High] `transplantWeatherFactor` is a dead export; the live helper is step-shaped and regime-blind

**Where.** `src/farmbench/engine/transplants.ts#transplantWeatherFactor` (lines 349–357) has no live
caller in `src/` — only a definition and test imports (`tests/unit/v6-domain-night.test.ts:300`,
`tests/harvest-context.test.ts:258`). The logic actually used by `#transplantEstablishmentPreview`
(lines 368–383) and `#transplantNightForecast` (404–437) is the private `#weatherFactorForNightMin`
(342–346): `0.9` at ≤0 °C, `0.95` at ≤5 °C, `1` otherwise, from
`weatherForRunDay({ seed, day, yearIndex }).tMinC`.

**Why it matters.** The symbol the prompt names as the authority is not the authority. The live
formula ignores crop hardiness (`weather.ts#FROST_CROP_HARDINESS_C`), the persisted climate/events
(`weather.ts#weatherForStateRead`) and the destination field's frost profile, and is discontinuous.
A hard freeze still only discounts by 10% through this path. This confirms the prompt's remaining
"[Medium-High] regime-blind" caveat.

**Exact fix.**
1. In `transplants.ts`, delete the private `#weatherFactorForNightMin` and have
   `#transplantEstablishmentPreview` call the exported `#transplantWeatherFactor(seed, day, yearIndex)`;
   keep `#transplantNightForecast` on the same call.
2. Extend `#transplantWeatherFactor` to accept optional `cropId`, `ClimateState`, `climateCatalog`,
   `events`, `tick` and a field frost offset; resolve via `weatherForStateRead`; return 0 at/below
   hardiness and ramp continuously (e.g. 0.85→1 from hardiness to ~8 °C).
3. Reuse the same resolved night in
   `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment` (see F6).

---

## F3 [Medium] Cold barely changes the banked bonus because of 2-decimal rounding

**Where.** `src/farmbench/engine/transplants.ts#useTransplantBatch` lines 487–494:
`Math.round(profile.establishmentBonusPct * 100 * effectiveHealthFactor) / 100`.

**Why it matters.** For pumpkin (`0.02`) a cold factor of `0.9` gives `Math.round(1.8)/100 = 0.02`,
identical to a warm night; potato `0.025 → 0.02` and dry bean `0.015 → 0.01` are coarse 0.005 steps.
The banked bonus therefore does not continuously track the night cold the card advertises. The
population marker (`transplantHealthPct = effectiveHealthFactor * 100`) does carry the cold, so the
lens survives only on that leg.

**Exact fix.** Store the fraction with enough precision, e.g.
`Math.round(profile.establishmentBonusPct * effectiveHealthFactor * 10_000) / 10_000`, and keep the
`0..0.05` invariant. Update `tests/unit/engine/remaining-gaps.test.ts:112` and
`tests/harvest-context.test.ts:256–260` expectations to the new precision (no constant/weather
retuning).

---

## F4 [Medium] No paired cold/warm transplant counterfactual; no runtime evidence

**Where.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (22–28),
`#PAIRED_ENVIRONMENTAL_LENSES` (1827–1860) and `#V6_PERSONA_LENSES` (1670+) contain no transplant or
chill lens; the paired lenses are crusting, heat, frost, hail and pest proxies. The committed
reference artifact therefore has no cold-versus-warm transplant delta.

**Why it matters.** The prompt's stage 5 asks for a fixed-seed yield and cash loss versus a warm
counterfactual. This audit did not re-probe runtime (operator constraint), and no committed artifact
supplies one. There is also no invariant asserting the cold factor is below the warm factor for a
seed whose nights straddle a threshold.

**Exact fix.** Add a `paired-transplant-chill-farmer` spec to `#PAIRED_ENVIRONMENTAL_LENSES` using
`cropTransform`-style opening transforms with a nursery batch, a ≥2-week horizon and `metric: 'nav'`
(or post-sale `cash`), requiring `careful − control > 0`; regenerate
`docs/reference/scripted-year-baseline.json` via `scripts/check-reference-year.ts`. Add a static
monotonicity assertion for `transplantWeatherFactor` across a cold/warm seed-day pair.

---

## F6 [Medium] The card and the planting frost gate read different night-weather authorities

**Where.** `src/farmbench/engine/observe-views.ts#buildObservation` (`transplantView`, lines
5902–5951) computes frost flags from `#transplantEstablishmentPreview` → `weatherForRunDay`
(year/regime-aware). `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment`
(lines 177–198) computes the binding gate from `dailyWeather(context.seed, state.clock.day).tMinC`
(no yearIndex/regime), then applies `frostAdjustedForecastMinC(field, ...)`.

**Why it matters.** In a non-neutral climate year the card can advertise `frostGated`/`frostRequiresOverride`
from one minimum while the hand-off gate uses another. An agent can be told to wait for a warm night
that the binding gate still treats as frost, or vice versa. The card also labels its frost basis as
"open-ground planting gate at the seeded night low", which is only true in the neutral regime.

**Exact fix.** Replace `dailyWeather(context.seed, state.clock.day)` in `#plantingFrostAssessment`
with `weatherForStateRead({ seed: context.seed, climate: state.climate, yearIndex: state.clock.yearIndex,
day: state.clock.day, climateCatalog, events, tick })` and use the same resolver in the transplant
preview; keep `frostAdjustedForecastMinC(field, ...)` as the only field-buffer adjustment.

---

## F5 [Low] Card disclosure says the preview is "never a settlement input" when it is one

**Where.** `src/farmbench/engine/observe-views.ts:5928–5929`:
`'seeded night minimum times batch health; an estimate, never a settlement input'`.

**Why it matters.** `#useTransplantBatch` banks the same `effectiveFactor` as
`transplantHealthPct`, which `crop-completion.ts#applyPlantCompletion` multiplies into population.
The disclosure could lead an agent to ignore the only cold-derived number that changes yield.

**Exact fix.** Reword to "settlement preview for the hand-off day: health × seeded night factor is
banked as field population health"; keep it out of the advisory `FORECAST_BASIS` label set.

---

## F7 [Low] `Math.max` keeps a stale warm bonus across repeat hand-offs

**Where.** `src/farmbench/engine/transplants.ts#useTransplantBatch` lines 487–494:
`transplantBonusPct: Math.max(field.transplantBonusPct ?? 0, …)`.

**Why it matters.** A field with no `cropStand` can accept another batch before the first planting
settles; a second cold hand-off cannot lower an already banked higher bonus. This is an edge case
but directly contradicts "cold cuts the banked bonus".

**Exact fix.** Make the latest consumed batch authoritative: overwrite `transplantBonusPct` with the
new value (and set/clear `transplantHealthPct` from the same factor), keyed by the consumed batch id;
document that prior markers are superseded, not accumulated.

---

## F8 [Low] Chill changes population and yield, not stand quality or grade; readout hides the folded credit

**Where.** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` changes
`populationFactor`/`yieldPotentialPerAcre` but not `seedQuality` or `cumulativeQuality`;
`src/farmbench/engine/harvest.ts#harvestGrade` and
`src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` grade from moisture/test weight/damage.
`src/farmbench/engine/observe-views.ts#populationBonusSplitReadout` (778–795) reads
`field.establishmentBonusPct ?? field.transplantBonusPct` only, while zoned planting clears those
markers at `crop-animal-expansion.ts:1048–1051`.

**Why it matters.** Stage 4's question expects a chill-reduced population to change stand quality and
eventual grade; today it does not, and the field card cannot show where the zoned bonus went.

**Exact fix.** Either add a bounded thin-stand quality leg persisted on `CropStand` and read by
`harvestQualityOverlay`, or disclose explicitly on the field card that chill is population/yield-only
and leaves grade unchanged; extend `#populationBonusSplitReadout` to report the stand's folded
establishment contribution when field markers are cleared.

---

## Verified working (source-verified, no runtime probe)

- **Orientation.** `transplants.ts#TRANSPLANT_CROPS`, `#TransplantBatchState`, `#raiseTransplants`;
  `observe-views.ts#buildObservation` publishes readiness, night min, frost flags and a 7-night
  window forecast; `greenhouse.ts:255–269` publishes batch health/alerts; both hand-off tools are
  registered in `TOOL_REGISTRY` and listed in `providers/prompt.ts#EXPANSION_TOOL_NAMES`.
- **Weather is seeded, not caller-minted.** `transplants.ts#transplantWeatherFactor` and
  `#transplantEstablishmentPreview` read `weatherForRunDay(...).tMinC`; the planting frost gate
  ignores caller-supplied forecasts (`registry-work-order-planting.ts#plantingFrostAssessment`).
- **One-shot hand-off.** `plant_transplants` binds an active/reserved order before consuming the
  batch; `useTransplantBatch` consumes exactly one batch, uses a monotonic id sequence, and
  `#restoreTransplantBatchAfterAbandonedPlanting` restores it if planting is abandoned before any
  stand exists.
- **Settlement is real, not a notice.** Cold → `transplantHealthPct` → `populationFactor`
  (`crop-completion.ts#applyPlantCompletion:942–954`, `crop-zone-commit.ts#applyZoneDECommit:837–849`)
  → `yield.ts#yieldPotential` → `crop-valuation.ts#growingCropValueCents` → `scoring.ts#computeNav`
  `growingCrops`; harvest lots are priced by `market-sale-paths.ts#settledLotPriceCents`.
- **New/changed symbols checked.** `water-operations.ts#frostHarvestGateForField` (810–842),
  `phenology.ts#stageForStandGdd` (650–675) and `weather.ts#cropCoefficient` (1737) are present and
  wired (`agronomy.ts:1937` uses `cropCoefficient`); `crop-completion.ts` is the planting-completion
  owner. These are intact and do not block this lens.

## Resolved since prior audit

The matching prior report in this folder is a historical lead only. Current source confirms the
following items it (or the matching v6 audit) flagged are now resolved:

- **Weather factor applied to the field stand** — `useTransplantBatch` banks
  `transplantHealthPct`; `crop-completion.ts` and `crop-zone-commit.ts` apply it to stand population.
- **Hand-off tools exist** — `raise_transplants` (order 153) and `plant_transplants` (order 154) are
  registered, phase-gated `'M/A/E'`, and provider-visible.
- **Bonus reaches yield/NAV (whole-field)** — `#establishmentBonusPct` folds the persisted fraction
  into `yieldPotentialPerAcre`, which `growingCropValueCents` and `computeNav` price. The zoned
  shortfall is F1 above, not a missing tool.
- **Nursery card publishes the establishment preview and window forecast** —
  `observe-views.ts:5902–6011` publishes `nightMinC`, `nightWeatherFactor`,
  `expectedEstablishmentPct`, `windowForecast` and frost flags.
- **Hand-off result reports the population effect** (prior report's "F5") — `plant_transplants`
  data now includes `establishmentFactorPct` and `establishmentBonusPct`
  (`crop-animal-expansion.ts:1063–1066`). This is unrelated to current F5 above.
- **Batch carries a health field** (matching v6 audit's `F102-01`) —
  `TransplantBatchState.healthPct` exists and `#advanceTransplantNight` updates it from greenhouse
  disease pressure.

Still open from the prior audit (current IDs in parentheses): whole-field vs zoned formula drift
(F1), regime-blind/step-shaped factor (F2, the prompt's named high-priority caveat), coarse bonus
rounding (F3), no paired cold/warm lens (F4), and the stale `Math.max` bonus (F7).
