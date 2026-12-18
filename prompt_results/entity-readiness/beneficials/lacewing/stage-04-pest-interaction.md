# Stage 4 - Pest interaction

Scope: does a live lacewing release against `soybean_aphid` and `corn_rootworm` change the relevant pressure and improve harvested quality or yield, and does a no-release field remain a control?

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean (day 130 stand, day 140 release), control counterfactual second field, horizon 365. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `PEST_PROFILES.soybean_aphid`, `PEST_PROFILES.corn_rootworm`, `pestPressureComponents`, `fieldPestQuality` | source-verified | Pass |
| Reachable | lacewing's targets are the only crop-relevant insect guilds on soybean/corn respectively (plus mite/weed profiles) | source-verified | Pass |
| Executed | `pestProfileIdsForPressure` -> `fieldPestSuppression` -> `fieldPestQuality` in the agronomy tick | source-verified | Pass |
| Effective | suppression changes the pest category of `dailyQualityProduct`, hence `cumulativeQuality` and harvest yield/test weight | source-verified (path); magnitude not measured | Unproven at runtime |
| Control | suppression is per-field and returns exactly 1 on a field with no release | source-verified | Pass structurally; the seeded pressure hash includes `fieldId`, so two fields are never bit-identical |
| Observable | scout `pestQuality`/`expectedLossPct`, field projection, release view | source-verified | Pass |
| Settled | no cash is created; the cost is expensed (stage 2) | source-verified | Pass |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `scout_field` (read), `release_beneficials` (mutation) |
| Registration / availability | `scout_field` phase `*`; `release_beneficials` M/A/E |
| Handler | scout computes advisory quality with `beneficialFieldFactor(field, clock, profile.id)`; release appends the record |
| Engine mutation | agronomy tick computes `pressureComponents` (`pestPressureComponents`) and `settledProfile` (`profileForCropState`), then `pestProfileIdsForPressure` and `fieldPestSuppression` |
| Scheduler / Night caller | `createAgronomySystem` every tick; quality record closed at Night in `advanceCropStandTick` |
| Persisted state / invariants | `CropStand.qualityHistory`, `qualityAccumulator`, `cumulativeQuality`; `FieldState.beneficials` |
| Observation | `fieldDecisionProjection`, `scout_field` |
| Ledger / NAV settlement | none at interaction time; harvest reads `cumulativeQuality` |
| Exact source symbols | `pestPressureComponents`, `profileForCropState`, `pestProfileIdsForPressure`, `fieldPestSuppression`, `fieldPestQuality`, `beneficialSuppression`, `advanceCropStandTick`, `seasonQualityIndex` |
| Evidence class | source-verified; no runtime probe |

## What the source actually does

- Pressure is a **guild aggregate** (`weeds`/`insects`/`disease`), not a per-species population. `pestProfileIdsForPressure` includes every non-provisional profile of a crop whose guild has pressure > 0 and whose stage filter matches, plus the settled profile id. On soybean during vegetative/flowering that includes both `soybean_aphid` and `two_spotted_spider_mite` whenever `insects > 0`.
- `cropRelevantBeneficialSuppression` then takes the minimum pest-specific factor. A lacewing release gives 0.7 through the aphid id and 1 through the mite id, so the result is 0.7 even when the mite is the pest that actually settled the field.
- The factor is applied once to the whole pest category: `q' = 1 - (1 - q) × 0.7`. It is not apportioned by the target pest's share of pressure.
- The stage gate is real: `soybean_aphid` is only in the pressure list during `vegetative`/`flowering`, `corn_rootworm` during `emergence`/`vegetative`. A release outside those windows contributes nothing unless the settled profile itself is the target.

## Source-derived magnitude bound (not a measurement)

For a generous upper bound assume the pest category is at its lowest possible floor on every day of the release: `p = 0.7` (the lowest floor among soybean/corn profiles). With one release `p' = 1 - 0.7 × 0.3 = 0.79`, a ratio of 1.1286.

- The pest category enters `seasonQualityIndex` with weight 0.22 (soybean) or 0.15 (corn).
- Full-season ratio: `1.1286^0.22 = 1.0270` (soybean), `1.1286^0.15 = 1.0183` (corn).
- A 35-day window inside a ~120-day stand covers ~29% of the season: about 0.8% (soybean) and 0.5% (corn) of yield at most.
- At catalog ceilings (soybean 70 bu × 1,150¢ = 80,500¢/acre; corn 220 bu × 460¢ = 101,200¢/acre) that is about **$6/acre** (soybean) and **$5/acre** (corn) of yield-linked revenue against a **$22/acre** release.

This uses the most favorable floor and assumes the release coincides with every susceptible day. A real season is less favorable. The bound does not include discrete grade/test-weight band crossings near a threshold, which are the only source-supported way the value could jump; nothing establishes such a crossing for this entity.

## Findings

- **BEN-W7 (Medium)** - guild-aggregate narrowing over-credits: any insect pressure makes every stage-susceptible insect profile "present", so lacewing suppression applies even when the dominant pest is untargeted (e.g. spider mites).
- **BEN-W1 (Medium, evidence)** - no committed test drives the harvest/settlement path with a release; the two-field control is also noisy because the pressure hash includes `fieldId`. See `findings-and-fixes.md`.

## Verdict

Pest interaction: **source-verified path, effectiveness not runtime-probed.** The suppression is real in the code and mathematically bounded, but the model cannot distinguish the target species from other guild members, and the source-derived economic upside on the quality channel is well below the release cost. A fixed-seed run with a same-field counterfactual (or a matched-pressure replay) is required to establish the sign.
