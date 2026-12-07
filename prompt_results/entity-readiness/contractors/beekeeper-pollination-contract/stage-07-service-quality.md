# Stage 7 — Service quality and gates

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Colonies land on field | Pass | Seams written at accept (`registry-apiary-contracts.ts:477-489`); `rentedHivesForField` maps seam→field (`bees.ts:805-831`). |
| Hive density per crop | Pass | `CROP_POLLINATION`: pumpkin 1, canola/sunflower 0.5, soybean 0.25, alfalfa 0.5 (`bees.ts:626-647`). |
| Rented hives stop on-farm contribution | Pass | `effectiveHives(apiary, rentedColonyIds)` excludes them (`agronomy.ts:1237-1244`; `bees.ts:783-797`). |
| Shortfall reduces pollination | Pass | `pollinationFactor` scales with hive coverage (`bees.ts:690-715`); settlement `coverage = fulfilled/required` (`1637-1648`). |
| Spraying blooming field checked | Pass | `beeHazardYieldFactor` at harvest (`crop-completion-harvest.ts:1084-1099`); beekeeper fallout at settlement (`bees.ts:1609-1626`). |
| Apiary quality does not conflict | Pass | Placement factor feeds `effectiveHives`; no second gate blocks accept. |

## Trace

- **Tool / schema:** `accept_contract`.
- **Handler:** records `requiredHives` and `coverageShortfall`
  (`registry-apiary-contracts.ts:466-471`).
- **Engine mutation:** pollination factor at flowering (`agronomy.ts:1345-1356`),
  harvest (`crop-completion-harvest.ts:1193-1202`).
- **Scheduler / Night:** delivery counted only while a colony is alive and the
  field is flowering during the window (`bees.ts:1573-1597`).
- **Persisted state / invariants:** colony IDs must exist in the apiary
  (`invariants-livestock.ts:557-568`).
- **Observation / alert:** observability tool reports required hives and
  foraging IDs (`tools/registry/observability.ts:732-775`).
- **Ledger / NAV:** settlement (stage 10).
- **Source symbols:** `CROP_POLLINATION`, `requiredHivesPerAcre`,
  `rentedHivesForField`, `beeHazardYieldFactor`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

No quality defect found. Shortfall affects both the live pollination factor and
the settled fee.
