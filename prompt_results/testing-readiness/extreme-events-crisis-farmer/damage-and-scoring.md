# Damage math and scoring

Whether hail/frost/heat/shatter losses are applied once and whether event response actually reaches the score. Result: **partially functional** (`E-02`, `E-04`).

Docs: [[crops#Crops and soil#Yield and harvest]], [[crops#Crops and soil#Planting timing and weather losses]], [[scoring#Scoring and benchmark#NAV and outcomes]], [[events-markets#Markets and risks#Event magnitude and breadth]].

## Hail

Chain: `src/farmbench/engine/agronomy.ts` computes the swath intensity once (1725-1755), then `yield.ts#hailDamageFactor` once into `physicalQualityRaw` (1756-1761, 1799). `hailDamageFactor` has exactly this one production caller. The kill gate separately uses `hailIntensity >= HAIL_KILL_THRESHOLD` to kill young stands (`crop-kill-gates.ts:228-237`), which is a stand-death outcome rather than a second yield multiplier. **No double application found.**

## Frost

`timing-curves.ts#frostKillFactor` is called from `crop-kill-gates.ts:82` through `frostKillGate` and returns `gradedFrostFactor` (0..1), which is folded once into thermal quality (`agronomy.ts:1974-1984`). `lat.md` notes the advisory `lodgingLossFactor` must not become a second multiplier; the frost path has no such duplicate. **No double application found.**

## Shatter

`timing-curves.ts#shatterLossFactor` is used by the settlement path (`crop-completion-harvest.ts:584-606`, with dry shatter disabled in `moistureCoupledHarvestLossPct` to avoid double counting) and re-derived by the observation path (`observe-views.ts:2494-2511`). The formula is duplicated but each path applies it once. Low risk: the two copies can drift; extract one `calibratedShatterFactor(cropId, moisturePct, daysDelayed, biologicalYield)` helper and assert observation == settlement in a parity test.

## Heat

### `E-04` (medium) The heat-dome band multiplies the generic flowering-heat loss on the same day

Chain in `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (148-196):

1. `floweringHeatFactor = floweringHeatYieldFactor(heatGroup.crop, stage, tMaxC, floweringHotDays)` (174-179) uses `FLOWERING_HEAT_RULES` (`timing-curves.ts:690-696`; corn threshold 32 °C, 2-4%/day, minimum 1 hot day).
2. If a dome is active, `floweringHeatFactor *= (1 - domeLossPerDay)` (182-195), where `domeLossPerDay` is the midpoint of `CALIBRATED_EXTREMES.heat_dome.cornPollinationLossPerDay` = (0.05+0.1)/2 = 0.075 (`calibrated-weather.ts:350-363`, `events.ts:854-863`).

So on a dome day a flowering corn stand is charged the generic 3%/day plus 7.5%/day for the same hot-day condition, and `thermalQuality` is also reduced by `heatStressFactor` before this factor is applied (`agronomy.ts:1601-1607`, 1974-1984). The calibrated band was defined as the dome's pollination loss, so pricing it on top of the generic pollination curve is a double count unless the two are deliberately different components. Nothing in `lat.md` documents that composition.

Fix: for dome-active days, take the stronger single authority, e.g. `floweringHeatFactor = Math.max(genericFactor, 1 - domeLossPerDay)` (or let the dome band replace the generic rule for corn), and document which channel owns pollination loss. Regression: positive - a dome day at 35 °C yields exactly the dome band (not the product); negative - a non-dome hot day is unchanged, and a non-flowering stage stays 1.

## Compound factor

`events.ts#compoundEventFactor` (1451-1457) caps at 2. It reaches `eventLossCents` (see `E-03`) and the quality fold `1 - (1 - product) × compoundFactor` (`agronomy.ts:1974-1984`), which amplifies the *loss* by up to 2×. Both are capped and deterministic; the open question is whether the same overlap is priced in both places for one event. Document the two channels or use one.

## `E-02` (medium) Event-response quality is never persisted or scored

- `events.ts#scoreEventResponse` (1385-1402) is called only by `src/farmbench/tools/registry/emergency-response.ts` (72-92), which puts `responseScore` and `responseBasis: 'event'` in the tool envelope.
- No engine system or state field stores it: `grep responseScore` finds only `observe-views.ts:1735`, where `responseScore` is an unrelated incident-action completion percentage.
- `src/farmbench/runner/conduct.ts#deriveConductProfile` has no event/incident-response input, and rankability telemetry does not read it.

The documented intent ([[events-markets#Markets and risks#Events]] "scored for response quality"; the task's "scoreEventResponse grades the agent's response and feeds conduct/score") is therefore not implemented: ignoring events is only punished through physical losses, never through a response grade.

Fix: persist a bounded response record (incident id, event id, response, score, clock) on the incident or a dedicated seam, validate it in `assertIncidentState`, and fold it into `deriveConductProfile` (e.g. mean response score) and the rankability telemetry; alternatively remove the claim from the docs. Regression: positive - a mitigated incident records score 1.0 and an ignored one 0, and the conduct profile changes accordingly; negative - a run with no incidents keeps conduct unchanged.
