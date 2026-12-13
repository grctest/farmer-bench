# Stage 6 - Premium cutting and grading

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Repeated cuts | source-verified | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`, `#flowerHarvestReady`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Four cuts for cut_flowers, three for sunflower_flowers, each re-gated |
| Premium grade minting is state-derived | source-verified | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` | florist_a/b/c at 88/72/50, cull below; disease 40% + physical 60%, delay 4 pts/day, heat band |
| Bunch units are enforced | source-verified | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` (`bunch`), `#FLOWER_STEMS_PER_BUNCH` | 10 stems (cut_flowers), 8 (sunflower_flowers) |
| Stem-to-bunch unit is not a bushel | source-verified | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | Non-bushel lots are redirected, not reinterpreted |
| Postharvest line and processing | source-verified | `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot` | Generic kg-based lines; bunch stays whole |
| Per-day capacity | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | Capacity kg/day per line; no flower line |
| Cooling energy | source-verified | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY` (900) + handling (200) | Charged per day |
| Graded shelf life | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7) | Dated life on graded lots |
| Premium grade table depth | source-verified (partial) | `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` | Only four grades; no per-stem-length or bloom-count tiering |

## Trace

- Public tool/action + schema: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`.
- Registration/availability: field_work; harvest needs a ready stand and a serviceable cooler; processing needs a line.
- Handler: harvest work order -> `applyFlowerHarvestCompletion`; postharvest registry entries.
- Engine mutation: stand reset/clear, `FL-<orderId>` lot, grade snapshot, vase life, cut labour ledger.
- Scheduler/Night: `runScheduler`; `advancePostharvestNight` ages graded lots.
- Persisted state/invariants: `FlowerCuttingState`, flower-quality snapshot, `assertHistoryAndGradedLots`.
- Observation/alert: flower expiry notices; postharvest alerts.
- Ledger/NAV: cut labour once; capital on line build; processing labour; expiry write-down.
- Repeatability: four cuts; line capacity per day.

## Gate verdict

Exposed: yes. Reachable: yes (cooler required). Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: functionally supported (source-verified). F94-03 records that the premium grade ladder is coarse and there is no flower grading line.
