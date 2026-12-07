# Stage 07 - Growth and monitoring

**Stage question:** Does a `corn_early` stand progress planted -> emergence -> vegetative -> flowering -> grain fill -> mature on its 1,250-GDD target with the stage markers shifted earlier, and can the agent see a lagging stand, flowering window and stress before it acts?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_field_status`, `get_crop_guide`, `get_replant_advice` and `get_observation` publish stage, GDD, predicted flowering, Ky stage, water/N stress and frost data. |
| Reachable | PASS | source-verified | A planted stand is enough; reads are phase `*`. |
| Executed | PASS | source-verified | `advanceFieldCrop` -> `advanceCropStandTick` runs each tick from the agronomy system; `quarterlyCropGdd` computes thermal time. |
| Effective | PARTIAL | source-verified | The stage ladder is driven by the stand's own GDD target; but GDD accrues regardless of trafficability, and `advanceStandDayWithClimate` (cited by the prompt) is test-only. |
| Observable & recoverable | PASS | source-verified | Stage, GDD, predicted flowering (labelled advisory), water Ky stage and replant fields are in field status; a failed stand carries a death cause. |
| Settled & durable | PASS | source-verified | Stand stage/GDD/quality history persist across ticks and are validated by invariants. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Stand creation sets stage `planted` and a flowering projection | `engine/phenology.ts:374-436` `createCropStand` | source-verified | confirmed |
| GDD is computed per quarter-day tick | `engine/phenology.ts:439-462` `gddForDay`; `engine/agronomy.ts:1126-1181` `quarterlyCropGdd` | source-verified | confirmed |
| Stage ladder is fraction-based (0.15/0.5/0.7/0.95) | `engine/phenology.ts:113-122` `STAGE_GDD_FRACTIONS`, `:465-479` `stageForGdd` | source-verified | confirmed |
| Stage authority respects vernalization for winter crops | `engine/phenology.ts:588-613` `stageForStandGdd` | source-verified | confirmed; `corn_early` has `vernalizationIncluded` absent |
| Vernalization progress exists but is irrelevant for `corn_early` | `engine/phenology.ts:979-992`; catalog `vernalization_included: false` (`corn_early.json:9`) | source-verified | confirmed |
| Photoperiod factor is applied through `effectiveGddForDay` | `engine/phenology.ts:1011-1101`; `engine/agronomy.ts:1143-1180` | source-verified | confirmed; corn is day-neutral |
| `advanceStandDayWithClimate` advances the stand in production | only caller is `tests/unit/engine/phenology.test.ts:375-403` (`grep` shows no `src` caller) | source-verified | **not wired** (F-09); the production path is `quarterlyCropGdd` + `advanceCropStandTick` |
| `dailyQualityProduct` folds six stress channels | `engine/phenology.ts:740-778`; consumed `:700-704` | source-verified | confirmed |
| Quality day must be closed at Night | `engine/phenology.ts:648-654` | source-verified | confirmed |
| Stand fails on frost/drown/hail/drought/heat with a cause | `engine/agronomy.ts:1772-1929` | source-verified | confirmed |
| GDD only accrues while trafficable | `lat.md/crops.md:29`; no trafficability gate in `engine/agronomy.ts:1321-1336` / `engine/crop-completion.ts:1773-1841` | source-verified | gap (F-08) |
| Predicted flowering is advisory at a fixed GDD/day | `engine/phenology.ts:14-50`; `tools/registry/observability.ts:675-684` | source-verified | confirmed |
| Field status exposes population, stage, flowering, stress and next tool hints | `tools/registry/observability.ts:460-466`, `:639-684`, `:902-933` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `plant_field` opens the stand; `get_field_status`, `get_crop_guide` and `get_observation` read it.
2. **Schema / availability.** `plant_field` phase `*`; reads phase `*` and provider-visible.
3. **Handler.** Planting completion creates the stand; status reads the stand from persisted state.
4. **Engine mutation.** `createAgronomySystem` -> `quarterlyCropGdd` (`agronomy.ts:1324-1336`) -> `advanceFieldCrop` (`crop-completion.ts:1773`) -> `advanceCropStandTick` (`phenology.ts:616`) updates `gddAccrued`, `stage`, `qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre`.
5. **Scheduler / Night.** Every phase tick in canonical order; the Night tick closes the daily quality integral.
6. **Observation.** Stage, GDD, predicted flowering, Ky stage, ET factor, frost escape, stress weights.
7. **Ledger / NAV.** Growing-crop value reads the stand (`engine/crop-valuation.ts#growingCropValueCents`) for NAV; no cash move.
8. **Invariants.** Stand sensitivities must sum to 1, quality ledger consistency is checked by the invariant hub.

## Source-verified specifics

- `STAGE_GDD_FRACTIONS` gives flowering at 50% of target = 625 GDD and maturity at 95% = 1,187.5 GDD for `corn_early`; full-season corn opens flowering at 712.5 and matures at 1,353.75. With the same daily thermal time, every marker is earlier for the hybrid - the prompt's "roughly eight days earlier" is directionally right (175 GDD / 12-22 GDD/day).
- `predictedFloweringDayFor` is recomputed from `plantingDay + round(gddTarget x 0.6 / 12)` and exposed with an `advisory: true` basis. It is not weather-updated.
- A stand with a failed stage stops accruing (`phenology.ts:645-647`), and no caller label can revive it.

## Gaps

- **F-09 (Low).** `advanceStandDayWithClimate` is a public/test helper with no production caller; the prompt's request to "verify it actually advances the stand" is satisfied only through the different live path.
- **F-08 (Medium).** Trafficability does not gate GDD, contrary to `lat.md/crops.md:29`.
