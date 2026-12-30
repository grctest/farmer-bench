# 05 — Bloom pollination

## Scope

`assess_hive_siting` and apiary management for flower bloom; `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`; whether bloom-busy hives change flower yield/grade and whether a bloom insecticide is blocked or penalized.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: no apiary; no apiary contracts; opening field has no flower stand yet
- Horizon: 365 days
- Probe: none; source-verified only

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass with tool naming caveat | `assess_hive_siting` is admitted in `quotesToolEntries` (apiary/`*`). The working apiary tool is `manage_bees` (`manage_bees` action `establish`, `place`, `reposition`, contracts). `manage_livestock` is gated on `state.livestock.length > 0` and `buy_livestock` excludes bees, so the prompt's "`manage_livestock` for species `apiary` where available" resolves to the separate `manage_bees` tool. | source-verified |
| Reachable | Pass | `assess_hive_siting` has no predicate; `manage_bees` is admitted without a `state.apiary` prerequisite for establishment/placement actions. `CROP_POLLINATION` carries `cut_flowers` and `sunflower_flowers` at 0.5 hives/acre with `light`/`fs25_boosted` sensitivity. | source-verified |
| Executed | Pass in source | `assess_hive_siting` calls `assessHiveSiting`; `manage_bees` establishes/places colonies, `requiredHivesPerAcre` and `canonicalPollinationFactor` compute the bloom factor, and `apiaryBloomActive` controls bloom service windows. | source-verified / not re-probed |
| Effective | Pass in source | `agronomy.ts` feeds `canonicalPollinationFactor` into `advanceFieldCrop`; `crop-completion-harvest.ts` uses `harvestPollinationValueFactor`; `harvestBeeHazardFactor` multiplies yield for insecticide applications completed in `flowering` with foraging colonies. `bloomSprayHiveRisk` is also surfaced in observation. | source-verified |
| Observable | Pass | `get_field_status` and `get_observation` expose pollination factor, required hives, effective hives, shortfall and bloom risk; `observe-alerts.ts` publishes `crop:bloom_drift` notices. | source-verified |
| Recoverable | Pass | The observation gives `manage_bees` or `spray_field` enabling hints; the `assess_hive_siting` response points at `manage_bees`. | source-verified |
| Settled and durable | Pass | Colony population/health/placement, contracts and seams persist; `assertExpansionState`-style apiary invariants/observations consume persisted state. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `assess_hive_siting` | `quotesToolEntries`; apiary; phase `*`; read-only; generated closed schema currently admits only generic `siteId` and rejects handler args `siteKind` / `neighbourDistanceKm` (F-12) | None | Handler reads `siteKind`/`neighbourDistanceKm` and calls `assessHiveSiting`; returns hazards, drift exposure, sensitive neighbour and `enablingTool: manage_bees` | None | No mutation | `assess_hive_siting` response is advisory; policy values are not persisted | None | `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool`; `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | source-verified |
| `manage_bees` (`establish`, `place`, `reposition`, contract actions) | `apiaryToolEntries`; phase `M/A/E`; provider-visible; no placeholder | No state predicate for the tool; handler requires/creates apiary state | Delegates to `manageBees` / contract handler; colony establishment debits cash, placement writes `apiarySeams` and colony placement factor; contracts reserve colonies for field bloom. | Apiary tick in scheduler/labor updates colony population, mite, health and bloom; Night passes persist. | `state.apiary`, `apiarySeams`, `apiaryContracts`; linked to field pollination. | Observation exposes hive and pollination state; `get_field_status` shows hives required/effective at `flowering`. | Colony purchase and upkeep post to apiary/cash; pollination contracts settle fees. | `src/farmbench/engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`, `#apiaryBloomActive`, `#bloomSprayHiveRisk`, `#POLLINATION_EFFECT_SENSITIVITY`; `src/farmbench/tools/livestock/apiary.ts` | source-verified |
| Flowering tick | `CROP_POLLINATION` entries for `cut_flowers`, `sunflower_flowers`; no caller-forged hive count | Stand must be at `flowering` | `agronomy.ts` computes `canonicalPollinationFactor` with effective hive count and weather; feeds `advanceFieldCrop` | Agronomy system in the canonical tick order | Pollination factor lands in stand `qualityHistory` / cumulative quality | `get_field_status` shows `pollination`, `hivesRequired`, `hivesEffective`, `pollinationDeficit`; observation has `pollinationPlan` before bloom | No direct ledger posting; affects future harvest value | `src/farmbench/engine/agronomy.ts` (`canonicalPollinationFactor` call); `engine/pollination-crops.ts#CROP_POLLINATION` | source-verified |
| Bloom spray hazard | `spray_field` is a separate tool; hazard is consumed by harvest settlement | Spray must be an insecticide completed while the stand was `flowering` with colonies foraging | `harvestBeeHazardFactor` calls `beeHazardYieldFactor`; `bloomSprayHiveRisk` reflects the same state for the player; `contractBloomSpray` is the shared gate helper | Agronomy/harvest settlement at completion | Persisted spray history, apiary state and `qualityHistory`; harvest factor affects yield | `observe-alerts.ts` emits `crop:bloom_drift` when hives forage; `get_field_status` displays risk and `manage_bees` hint | No separate ledger posting; affects saleable yield, not a direct cash mint | `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor`; `engine/apiary-gates.ts#contractBloomSpray`; `engine/bees.ts#bloomSprayHiveRisk` | source-verified |

## What is actually live

- Flower ids are present in `CROP_POLLINATION` at 0.5 hives/acre; `requiredHivesPerAcre` and `canonicalPollinationFactor` are live on the flowering tick and harvest value path.
- Bloom-busy hives change the realized pollination factor, which changes accumulated crop quality and harvested bunch yield/quality.
- A bloom insecticide is not rejected at the spray booking boundary; it is penalized through `harvestBeeHazardFactor` if the spray record matches `flowering` and colonies are foraging. An advisory alert (`bloomSprayHiveRisk` / `crop:bloom_drift`) is emitted, but the exact same penalty is not a blanket rejection.
- `assess_hive_siting` can evaluate the default site, but its closed generated schema drops the handler's custom siting arguments. That is recorded as F-12.

## Stage findings

- **F-12 (Low):** `assess_hive_siting` has no hand-written schema; the generated fallback admits only generic `siteId` (and unrelated common keys), so `siteKind` / `site_kind` and `neighbourDistanceKm` / `distanceKm` are not accepted at the provider boundary even though the handler reads them.

The previously resolved flower-pollination seam (HI-05 in the supplied notes) is confirmed present in current source and is not re-opened as a finding.

## Stage verdict

**Functional source path — source-verified, not runtime-probed.** Flower pollination is connected to hive density, weather, bloom activity and harvest yield/quality; the siting readout has a localized schema drift.
