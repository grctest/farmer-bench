# Findings and fixes — `deer` (Deer)

Severity-ranked from current `src/` only. No Critical finding: no state corruption, harness crash or money mint found in source for this entity. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Wildlife control catalogue is computed but never published |
| High | F-02 | Observation freshness is documented for damage but not implemented |
| High | F-03 | Economic decision uses cross-species maximum pressure |
| Medium | F-04 | Vulnerable-day window and seasonal peak use different time coordinates |
| Medium | F-05 | `wildlifeControlSuppressionForSpecies` returns remaining damage, not suppression |
| Medium | F-06 | `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` is structurally unreachable |
| Medium | F-07 | Species are never absent from their season |
| Medium | F-08 | Damage-path threshold uses cheapest global control and saturated max loss |
| Medium | F-09 | Economic threshold is advisory; no install guard |
| Medium | F-13 | Scouting silently activates hidden damage |
| Low | F-10 | Wildlife alerts omit structured `enablingTool` |
| Low | F-11 | All-zero observation shortcut publishes hidden truth and noise arg is untyped |
| Low | F-12 | Duplicate control installs are not specifically rejected |

## F-01 (High) — Wildlife control catalogue is computed but never published

**Evidence.** `buildObservationContext` builds `wildlife.controls` from `WILDLIFE_CONTROLS` with `enablingTool: install_wildlife_control` at `src/farmbench/engine/observe.ts:522–569`, but `buildObservation` (`:2170–2528`) never spreads or returns `wildlife`. No public tool enumerates control ids, costs, targets or efficacy; the tool description does not list ids, so a text-only agent cannot discover the four ids without reading source.

**Exact fix.** Destructure `wildlife` from `context` in `buildObservation` and add it to the returned `Observation` (or add a `get_wildlife_controls` read tool backed by `WILDLIFE_CONTROLS`). Keep the catalogue as the single authority for costs/efficacy.

**Regressions.** Positive: a fresh observation contains four control entries with `targetIds`, `costCentsPerAcre`, `efficacy`, `persistenceDays`, `habituationPerDay` and `enablingTool: install_wildlife_control`. Negative: assert no observation can omit the catalogue while `WILDLIFE_CONTROLS` is non-empty.

## F-02 (High) — Observation freshness is documented for damage but not implemented

**Evidence.** `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` is documented as "stale for alerts and damage" (`src/farmbench/engine/wildlife.ts:132–133`), and `freshWildlifeObservation` enforces the age for alerts/status (`:367–436`), but `wildlifeFieldFactor` (`:322–365`) reads only hidden `wildlifePressure` and the seam; it never consults observations. Damage continues at full hidden pressure after all sightings go stale.

**Exact fix.** Either gate `wildlifeFieldFactor` on `freshWildlifeObservation` (return 1 when no fresh sighting) or correct the constant comment and `lat.md/precision-agronomy.md` to state that hidden pressure is authoritative once the seam exists. Choose one authority and test it.

**Regressions.** Positive: a scouted planted field observed at day 0 yields factor 1 at day 31 (freshness gate) and status reports `staleObservation: true`. Negative: assert the chosen contract is symmetric — if hidden pressure wins, a stale observation must not change the factor or the documentation.

## F-03 (High) — Economic decision uses cross-species maximum pressure

**Evidence.** `installWildlifeControl` calls `wildlifeTreatmentDecision(profile, observedWildlifePressure(field, clock))` (`src/farmbench/engine/wildlife.ts:518–521`); `observedWildlifePressure` is the maximum across all species in the latest record (`:386–401`). The decision is attributed to a control whose `targetIds` may not include the species producing that maximum.

**Exact fix.** Filter observations to `control.targetIds` inside `wildlifeTreatmentDecision` and pass the record (or per-target pressure) from both `installWildlifeControl` and `get_wildlife_status` instead of the global max.

**Regressions.** Positive: A soybean field with high observed rabbit pressure and negligible deer pressure still reports `economicPayback: true` for `deer_fence`, because `observedWildlifePressure` takes the maximum over all five species. Negative: assert a control whose targets have zero observed pressure reports `economicPayback: false`, `preventableLossCentsPerAcre: 0` and no positive net benefit.

## F-04 (Medium) — Vulnerable-day window and seasonal peak use different time coordinates

**Evidence.** `wildlifePressure` peaks at run day `peakDay` (`wildlife.ts:181–185`), while `wildlifeFieldFactor` gates damage on `daysPlantedFor(field, clock)` against `vulnerableFromDay`/`vulnerableToDay` (`:151–158,349–354`). Peak day 210 is reachable on corn/soybean, but the 0–365 day window is measured from planting, not from the run-day peak; alfalfa/wheat planted after day 210 see only the decaying tail.

**Exact fix.** Pick one coordinate: compare `clock.day` to `vulnerableFromDay/ToDay` (run-day windows), or rename the fields to `vulnerableDaysAfterPlanting` and derive the seasonal band from `daysPlanted` too. Update `lat.md/precision-agronomy.md` and the prompt-facing expectations.

**Regressions.** Positive: at run day `peakDay` a planted host field has maximum seasonal pressure inside the vulnerable window for every profile. Negative: assert no planting date places `peakDay` strictly outside the window for a profile whose active range covers the season.

## F-05 (Medium) — `wildlifeControlSuppressionForSpecies` returns remaining damage, not suppression

**Evidence.** The helper starts at 1 and multiplies by `1 − efficacy` (`src/farmbench/engine/wildlife.ts#wildlifeControlSuppressionForSpecies:295–314`): it returns the fraction of damage that survives control. `wildlifeFieldFactor` happens to multiply by it (`:356–362`), so arithmetic is correct, but the name and "one suppression authority" comment state the opposite convention.

**Exact fix.** Rename to `wildlifeDamageRemainingForSpecies`, or invert the return to true suppression and change `wildlifeFieldFactor` to `damage × (1 − suppression)`. Keep one convention and assert a 0.78-efficacy fence multiplies deer damage by 0.22.

**Regressions.** Positive: one active 0.78-efficacy control yields species damage multiplier 0.22 and a larger factor than no control. Negative: expired/non-target controls leave the multiplier exactly 1 and two controls never stack below the best single efficacy.

## F-06 (Medium) — `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` is structurally unreachable

**Evidence.** Sum of all five published `damagePerAnimalDay` values is 0.045 + 0.03 + 0.025 + 0.05 + 0.035 = 0.185 and pressure ≤1, so damage before the cap is ≤0.185 (the largest host overlap, soybean, is also 0.185). `Math.min(0.4, damage)` (`wildlife.ts:363`) can never bind.

**Exact fix.** Set the cap to an achievable ceiling (e.g. 0.18) if 40% was a typo, or raise per-species damage if 40% is intended; add a unit test driving all host species to pressure 1 that asserts the cap binds. Do not raise damage without calibration review.

**Regressions.** Positive: crafted all-host pressure-1 state with no controls produces factor exactly `1 − publishedCap`. Negative: a non-host crop or absent seam still returns exactly 1 regardless of the cap.

## F-07 (Medium) — Species are never absent from their season

**Evidence.** The seasonal band is `0.25 + 0.75×…` with a hard 0.25 floor (`wildlife.ts:183–185`), so a host crop always has nonzero pressure far from `peakDay`. The prompt contract says the animal is "present only in its season"; noise hides this from the agent but not from damage.

**Exact fix.** Remove the floor (`max(0, 1 − distance/spread)`) to make out-of-season pressure exactly 0, or document the 0.25 baseline in `lat.md/precision-agronomy.md` and the tool description. Keep the `wildlifeObservation` all-zero shortcut consistent.

**Regressions.** Positive: a host field beyond `spreadDays` from `peakDay` returns pressure 0 and observation 0. Negative: the same draw at `peakDay` remains ≥ raw × 1.0 and reproducible to 2 dp for a fixed seed.

## F-08 (Medium) — Damage-path threshold uses cheapest global control and saturated max loss

**Evidence.** `wildlifeFieldFactor` derives `pressureFloor` from the cheapest *installed* control regardless of target and with `maxYieldLossPct: 1` (`wildlife.ts:329–344`). `wildlifeTreatmentDecision` computes `maxLossPct = min(1, damagePerAnimalDay × exposureDays)`, which saturates to 1 for every species (deer 5.4, goose 1.35, crow 2.5, vole 6, rabbit 3.15 before clamping). A cheap rabbit repellent changes the damage floor for non-target voles/crows.

**Exact fix.** Compute the floor per species from controls whose `targetIds` include that species and from the species-specific loss band, and share one threshold helper with `wildlifeTreatmentDecision`.

**Regressions.** Positive: installing a rabbit repellent leaves the vole damage floor unchanged. Negative: a non-target control never changes another species' damage factor for the same seed and field.

## F-09 (Medium) — Economic threshold is advisory; no install guard

**Evidence.** `economicThresholdPressure` is live as a damage-path floor and as `economicPayback` in tool data (`wildlife.ts:518–539`, `registry/wildlife.ts:175–193`), but `install_wildlife_control` charges and installs whenever cash suffices (`registry/wildlife.ts:110–136`). A below-threshold observation does not block a purchase.

**Exact fix.** Add a state-derived guard in `installWildlifeControl` (e.g. `requireEconomicPayback: true` with `BELOW_ECONOMIC_THRESHOLD`), or label the flag `advisoryOnly` in the schema/description so no caller can claim enforcement.

**Regressions.** Positive: a below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` and leaves ledger/field untouched when requested. Negative: an above-threshold install posts exactly `acres × costCentsPerAcre` and records the control.

## F-10 (Low) — Wildlife alerts omit structured `enablingTool`

**Evidence.** `wildlifeAlerts` puts the next tool in the message string (`use scout_wildlife` / `use install_wildlife_control`, `wildlife.ts:610–618`) but never sets `AlertObservation.enablingTool` (`observe.ts:1152–1170`). `buildDayPrompt` promotes `alert.enablingTool` into the actionable slice (`providers/prompt.ts:273–275`), so the hint may be truncated.

**Exact fix.** Set `enablingTool` on the pressure alert to `scout_wildlife` or `install_wildlife_control` as appropriate; keep `requires: file_complaint` on the crop-damage alert.

**Regressions.** Positive: a high-pressure field yields an alert whose `enablingTool` is a provider-visible registered name. Negative: `validateRegisteredToolReference` accepts every wildlife alert enabling tool.

## F-11 (Low) — All-zero observation shortcut publishes hidden truth and noise arg is untyped

**Evidence.** When every species pressure is zero, `wildlifeObservation` returns exact zeros with no noise (`wildlife.ts:198–200`), so the agent learns hidden truth exactly. `noiseMultiplier` is admitted by the generated schema but has no type entry in `toolArgSchema` (`input-schema-fallbacks.ts#toolArgSchema:1075–1091`), so a non-numeric value is silently defaulted.

**Exact fix.** Always add the independent noise draw (relying on clipping/rounding), or document the zero shortcut as intentional. Add `noiseMultiplier` to `TYPED_TOOL_ARGS` as `{type: number, minimum: 0.5, maximum: 2}`.

**Regressions.** Positive: a host field far from peak publishes a noisy value not provably equal to hidden pressure; a string `noiseMultiplier` fails dispatch validation. Negative: observed values stay in [0,1] and 2 dp for multipliers in [0.5,2].

## F-12 (Low) — Duplicate control installs are not specifically rejected

**Evidence.** `installWildlifeControl` checks only cap and cash (`wildlife.ts:478–490`); installing the same `controlId` twice on one field is accepted under the cap. The prompt enumerates "a duplicate control" as a failure mode with a specific, non-destructive rejection.

**Exact fix.** Add a duplicate guard against active controls with the same `controlId`, returning `DUPLICATE_CONTROL` before any ledger posting; register the code in `tool-codes.ts` if needed.

**Regressions.** Positive: a second same-id install returns `DUPLICATE_CONTROL` and cash/field are unchanged. Negative: installing a different valid control still posts cost and appends a bounded record.

## F-13 (Medium) — Scouting silently activates hidden damage

**Evidence.** `recordWildlifeObservation` creates `field.wildlife` (`wildlife.ts:574–582`) and `wildlifeFieldFactor` returns 1 only when that seam is absent (`:322–324`). A scout visit therefore turns on hidden-pressure damage for a previously unmodelled field; the tool description mentions cost and noisy values but not this activation.

**Exact fix.** Disclose activation in the tool description and `lat.md/precision-agronomy.md`, or split observation from damage activation with an explicit `enable_wildlife_model` action so observation alone is non-mutating beyond its fee.

**Regressions.** Positive: a scouted planted host field shows factor < 1 at peak pressure and the description states this. Negative: an unscouted, unprotected planted field returns exactly 1 all season.

