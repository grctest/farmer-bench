# Gate 4 — Propagating

**Verdict: Pass** (source-verified; no runtime probe). `corn_early` failure reaches neighbouring `corn`, shared machines/crew, bins, the `ip_corn` buyer and rotation through real callers.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Propagation path | Mechanism (source-verified) | Exact symbol / caller |
|---|---|---|
| Rotation pathology to next corn | `ROTATION_PATHOGEN_HOST_GROUPS.corn` and `.corn_early` both = `corn_row_crop`; `rotationPathogenPressure` reads persisted `fieldHistory` host group; `ROTATION_INTERVAL_YEARS.corn_early = 1` | `crop-quality.ts#rotationPathogenPressure`, `field-history.ts#unharvestedCarryoverFitnessFactor` |
| Continuous-corn penalty | `continuousCornYieldFactor` in harvest settlement; `corn_early` shares the `corn` continuous-continuity penalty via `marketCrop` | `crop-completion-harvest.ts` (`harvestedYield`), `yield.ts#consecutiveCornSeasons` |
| Weed seedbank to next crop | `advanceWeedSeedbank` + `rotationWeedPressure` row-crop 0.08 penalty | `soil.ts#advanceWeedSeedbank`, `crop-quality.ts` |
| Shared machines / crew | Harvest and planting work orders consume `machinery` and `labor` capacity; a late/failed hybrid occupies the same machines as `corn` | `scheduler/capacity.ts`, `registry-work-order-*.ts` |
| Shared bins | `storage-logistics.ts#binMixingSpoilageShare` spreads a damp hybrid lot's moisture into co-located lots; `binSpoilageLossBu` applies | `market-system.ts` Night |
| `ip_corn` buyer | `specialty-contracts.ts#isCornEarlyVariety` blocks `ip_corn` premium on a `corn_early` variety unless `offTypePct` within tolerance; variety stamped on lot from plant work order | `specialty-contracts.ts`, `harvest.ts` lot `varietyId` |
| Pathogen pressure to neighbours | `diseaseInfectionPressure` includes `inoculum` from `fieldHistory` same-crop rows; host-group share means `corn_early` residue feeds `corn` | `crop-zones.ts#cropWeatherStress` |
| Year rollover | `fieldHistory`, `weedSeedbank`, `soil.compaction`, `cropStand`, lot grade/moisture and receivables persist across `yearIndex + 1` | `clock.ts#advancePhase`, `field-history.ts` |

## Propagation evidence note

- `binMixingSpoilageShare` and `siloHeatingRisk` are Night callers (`market-system.ts`) applied to all stored lots regardless of the aliased crop id.
- `rotationPathogenPressure` uses the persisted history; a `corn_early` crop planted after `corn` on the same host group receives the interval penalty.
- `pestSettledValueFactor` reads `PEST_PROFILES` for the crop; `corn_early` is present in `corn_rootworm`, `gray_leaf_spot`, `waterhemp`.

**Caveat (see Gate 5 / F-2):** the unharvested `corn_early` carry-over marker is not written (only `pumpkin` and `dry_bean` are in `UNHARVESTED_HISTORY_MARKERS`), so the *unharvested* propagation route is weaker than the harvested one. Harvested `corn_early` does persist history and propagates normally.
