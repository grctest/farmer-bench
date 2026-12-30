# Gate 4 — Propagating

Verdict: **Partially functional** (the prompted propagation vectors are mostly absent).

Shared weather and labour exist, but pumpkin consequences do not propagate to a neighbouring crop stand or to other lots in shared holding. Bloom spray affects the treated stand's harvest value and apiary colonies; drift complaints reach community neighbours only.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` at `flowering`, `manage_bees`, `manage_harvest` crew booking, `transfer_lot`/storage operations. |
| Handler | `applySprayWorkOrder` records the spray; `harvestBeeHazardFactor` and `bloomSprayHiveRisk` read persisted completed sprays. |
| Engine mutation | `harvestBeeHazardFactor` returns `beeHazardYieldFactor` multiplied into `diseaseFactor` for the treated stand only; `apiary` colony health is mutated by drift; no neighbour field's `cropStand` is mutated. |
| Scheduler / Night caller | Apiary drift and community complaints resolve on tick; harvest completion applies the bee-hazard factor. |
| Persisted state | Treated stand's `qualityHistory`/lot value; apiary colony health; neighbour relations (`neighbours.json`); no neighbour crop state. |
| Observation / alert | `crop:bloom_drift` (`spray_field` enabling tool) when a bloom insecticide completes with foraging colonies; community drift complaint notices. |
| Recovery action | `manage_bees` (hive adjustment) / `spray_field` (change product). No neighbour repair path exists because no neighbour damage is created. |
| Buyer / disposal gate | No direct propagation into a buyer gate. |
| Ledger / NAV settlement | Only the treated stand's value and apiary value move; no neighbour NAV effect. |
| Source symbols and evidence class | `engine/crop-completion-harvest.ts#harvestBeeHazardFactor`; `engine/observe-alerts.ts` `crop:bloom_drift`; `engine/bees.ts`; `engine/crop-quality.ts#rotationPathogenPressure` (source-verified). |

## Refutations

- **Bloom spray → neighbour stand:** no caller applies spray drift to a neighbouring field's `cropStand`; `spray_field` writes the treated field only.
- **Shared-holding rot spread:** `binMixingSpoilageShare` is a moisture-spread bin helper for grain/oilseed; produce lots are keyed per lot and `advanceStoredCropQuality` decays each independently. No shared-holding rot multiplier exists.
- **Disease/rot pressure across seasons:** `rotationPathogenPressure` is a rotation-fitness helper, not a spread path for a live pumpkin stand.

**Verdict: Partially functional.**
