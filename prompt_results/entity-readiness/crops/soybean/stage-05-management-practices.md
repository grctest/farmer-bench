# Stage 05 - Management practices: best and worst

**Stage question.** Do the documented best practices (prepared seedbed, 140,000 seeds/ac at a 0.875 final stand, correct depth/down-force, scouting before spraying, PHI/REI/label compliance, care around flowering) and worst practices (wet/frozen seedbed, forcing an untrafficable field, an out-of-calibration planter or sprayer, an unmatched header, a combine set too fast, spraying flowering soybeans beside hives) each change persisted state, with blocked work recoverable rather than paid and forgotten? Is the mulch/no-till residue credit handled per the crop's flags, and does a no-till field refuse a `till` order?

**Path reality.** The whole-field planting path prices seedbed, down-force, plate/meter setup, mulch and roll bonuses. The zoned planting path prices population response and variety but not the seedbed/down-force/setup/mulch legs.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`, `spray_field`, `harvest_field`, `till_field` are registered with their optional arguments. |
| Reachable | Pass | source-verified | All are phase `*` or `M/A/E` with no hidden prerequisite. |
| Executed | Partial | source-verified | Whole-field settlement reads the practice inputs; zone settlement ignores most. |
| Effective | Partial | source-verified | Seedbed/down-force/setup/mulch change whole-field potential; zone potential ignores them. |
| Observable & recoverable | Pass | source-verified | Warnings, `COLD_SEEDBED_ZERO_YIELD`, `IMPLEMENT_INCOMPATIBLE`, `FIELD_NOT_TRAFFICABLE`, PHI sample grade and queued orders with enabling tools. |
| Settled & durable | Pass | source-verified | Effects persist on the stand, lot and field stamps. |
| Repeatable & economical | Partial | source-verified | See stage 13. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Seedbed establishment factor and 8% same-year prepared-seedbed bonus | `src/farmbench/engine/crop-interventions.ts:116-126` (`SEEDEBED_ESTABLISHMENT_BONUS_PCT`), used at `src/farmbench/engine/crop-completion.ts:1011-1028` | source-verified | Confirmed |
| Down-force prices establishment | `src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor`, re-exported at `crop-completion.ts:487` | source-verified | Confirmed |
| Plate/meter mismatch cuts establishment | `src/farmbench/engine/crop-completion.ts:466-481` (`plateMeterEstablishmentFactor`), `PRECISION_METER_ESTABLISHMENT_FACTOR` at `:464` | source-verified | Confirmed |
| Population error is bounded and priced | `crop-completion.ts:788-799` (order seed data must match the rate) | source-verified | Confirmed |
| Mulch-before-cultivate +2.5% is live and soybean is eligible | `src/farmbench/engine/timing-curves.ts:1141-1150` (`MULCH_BONUS_CROPS` includes `soybean`), consumed at `src/farmbench/engine/crop-completion.ts:972-993`, `:980` | source-verified | Confirmed - the prompt's caution is satisfied |
| Post-sowing roll +2.5% inside the 5-day window | `timing-curves.ts:1152-1153` (`ROLL_WINDOW_DAYS`), `crop-completion.ts:982-993`, `yield.ts:492-496` | source-verified | Confirmed; total bonus capped at 5% |
| No-till refuses `till` | `src/farmbench/engine/tillage-policy.ts:75-103` (`TILLAGE_FORBIDDEN_OPERATIONS.no_till = ['till','plow']`), refused at `src/farmbench/tools/registry-work-orders.ts:531`; also `state/invariants-extra.ts:1874` | source-verified | Confirmed |
| Header must cover the crop or an explicit mismatch override is needed | `src/farmbench/tools/registry-work-order-harvest.ts:403-443`; `src/farmbench/engine/machinery.ts:967` (`headerCoversCrop`) | source-verified | Confirmed |
| Wrong header carries a priced loss | `src/farmbench/engine/harvest.ts:454` (`headerMismatchOutcome`), applied in `harvestToInventory` at `:842-849` | source-verified | Confirmed (18% loss + 5% dockage per the published constant) |
| Combine settings windows exist | `src/farmbench/engine/machinery.ts:1615` (`COMBINE_SETTING_WINDOWS`), `:832` (`checkMachineConfigure`), `:1665` (`crackedGrainDockPct`) | source-verified | Confirmed |
| Combine settings change rotor loss, cracked grain and dockage at settlement | `src/farmbench/engine/harvest.ts:355-...` (`combineLossFromSettings`); `src/farmbench/engine/crop-completion-harvest.ts:833`; Night re-check `src/farmbench/engine/machinery-system.ts:669`, `:1449-1514` | source-verified | Confirmed |
| PHI violation downgrades the lot to sample | `src/farmbench/engine/crop-completion-harvest.ts:642-666` | source-verified | Confirmed |
| REI entry is gated with a supervisor override path | `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` | source-verified | Confirmed |
| Bloom spray near foraging hives is priced | `src/farmbench/engine/bees.ts:665-675`; `crop-completion-harvest.ts:1079-1099` (`beeHazardYieldFactor`) | source-verified | Confirmed |
| Untrafficable field is refused on both paths | `registry-work-order-planting.ts:797-807` (whole field), `:1744-1754` (zoned) | source-verified | Confirmed |
| 214 L/ha FS25 rate is provenance only | `src/farmbench/tools/registry/observability.ts:1744-1749` ("not used for planted population") | source-verified | Confirmed |
| Zone plant ignores seedbed/down-force/setup/mulch | `src/farmbench/engine/crop-zones.ts:466-573` (`plantZone`) | source-verified | Divergence |

## End-to-end trace

- **Public tools:** `plant_field` (`field-work.ts:273`), `spray_field` (`field-work.ts:352`), `harvest_field` (`field-work.ts:628`), `till_field` (field work).
- **Schema / registration / availability:** all in the single registry; optional args admitted through the generated fallback surface (`input-schema-fallbacks.json`).
- **Handler:** planting rejects cold seedbeds only at zero predicted quality (`registry-work-order-planting.ts:1358-1372`); spraying runs label/PHI/REI/drift checks; harvest checks header compatibility.
- **Engine mutation:** `applyPlantCompletion` folds seedbed, setup, mulch, roll and plow factors into `yieldPotentialPerAcre` (`crop-completion.ts:1010-1056`); `applyHarvestCompletion` prices header/combine/shatter/moisture.
- **Scheduler / Night:** work orders bind machines/operators; `machinery-system` re-applies combine loss once (`hasCombineLossApplied`).
- **Observation:** warnings and codes are returned in tool data; `get_field_status` publishes mulch carry state (`observe-alerts.ts:1097-1111`).
- **Ledger / NAV:** fuel/wear posted by the scheduler; no separate practice ledger.
- **Invariants:** tillage policy asserted per order (`invariants-extra.ts:1874`).

## Source-verified specifics

- `MULCH_BONUS_CROPS` includes `soybean` and the bonus is applied at harvest settlement, so the prompt's "do not assume" caution resolves positively.
- A no-till field is refused at order creation, not silently accepted, and the invariant re-checks it.
- The 0.875 stand fraction is used for the seed-population acceptance band, not for soybean yield (only canola carries its catalog stand fraction into potential - `crop-completion.ts:1004-1008`).

## Gaps

- **High (SBA-01):** zone planting does not apply seedbed, down-force, planter setup or mulch/roll bonuses, so the default path cannot reward good planting practice.
- **Low:** the 0.875 final-stand fraction does not reduce soybean realized stand or yield; `emergedPlantsPerAcre` starts from the replant target (135,000) instead, which is above the catalog's 122,500 final stand.
