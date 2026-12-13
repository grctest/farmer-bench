# Stage 2 - Separate IDs

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Flower ids are distinct from oilseed sunflower | source-verified | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` | `cut_flowers`, `sunflower_flowers` are flowers; `sunflower` is not |
| Named flower variety rows | source-verified | `src/farmbench/catalog/data/varieties/varieties.json` (four flower rows), `src/farmbench/engine/varieties.ts#varietiesForCrop` | MX-04 confirmed resolved |
| Whole-field flower lot namespace | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`FL-${order.id}`) | Disjoint `FL-` prefix from grain haul `L-<orderId>-ELEV` |
| Zoned flower lot namespace | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` (`L-<field>-<zone>-<crop>-Y<year>-cutN`) | Shares the `L-` prefix with grain lots (F95-02) |
| Stand identity | source-verified | `src/farmbench/engine/phenology.ts#createCropStand` (single `cropId` per stand) | One stand cannot mix a flower and oilseed crop |
| Lot identity is unique | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (id uniqueness across collections) | Duplicate ids fail closed |

## Trace

- Public tool/action + schema: `plant_field`, `get_fields`, `get_variety_ranking`.
- Registration/availability: field_work; variety ranking in observe.
- Handler: planting work-order handler validates the variety before selecting the zoned or legacy path.
- Engine mutation: stand with one crop id; harvest mints a lot id.
- Scheduler/Night: `runScheduler`.
- Persisted state/invariants: stand and lot ids under the uniqueness invariant.
- Observation/alert: field status shows crop id and variety.
- Ledger/NAV: lot value by crop.
- Repeatability: new stand per season.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: mostly functional; the zoned prefix collision is a Medium namespace gap (F95-02), not a cross-posted inventory defect.
