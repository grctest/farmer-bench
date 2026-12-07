# Stage 3 - Weather adjustment

Adjust water for heat/freeze and trace heat-intake effects into the herd tick.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock action=water` / `manage_water` (`src/farmbench/tools/livestock/livestock.ts:142`); `get_winter_ration` (`src/farmbench/tools/registry/field-work.ts:1815`). |
| Reachable | Pass | `manage_water` requires livestock (`livestock.ts:148-149`). |
| Executed | Pass | `manageLivestock` water path; trough sizing `sizeWater` (`src/farmbench/engine/livestock-ration.ts:490`). |
| Effective | Pass | `heatIntakeFactor` applied in the tick (`src/farmbench/engine/livestock-tick.ts:838`); `thermalBandsForDay` (`livestock-ration.ts:1110`) used at `livestock-tick.ts:236`. |
| Observable | Pass | Undersized trough and frozen-water notices (`livestock-husbandry.ts:495-517`). |
| Settled | Pass | Water state persisted on `herd.waterQuality`. |
| Repeatable | Pass | Deterministic. |

## Trace

- Tool/schema: `manage_water` -> `manageLivestock(action: 'water')` (`livestock.ts:150-155`).
- Handler: water path in `manageLivestock`; trough sizing in `herdDiscipline`.
- Engine mutation: `herd.waterQuality` (troughSpaces, flowLpm, heated).
- Scheduler/Night caller: tick heat adjustment (`livestock-tick.ts:838`), `livestock-tick-helpers.ts:187`.
- Persisted state/invariants: water quality on herd.
- Observation/alert: sizing/freeze notices.
- Ledger/NAV: water operation costs via `manage_water_ops` when repairing.
- Recovery: a failed `water_system` is repaired via `repair_infrastructure_asset`
  (`src/farmbench/tools/registry/infrastructure.ts:250`), named as `enablingTool` by the
  livestock rejection (`registry-livestock.ts:2107`).
- Source symbols: `sizeWater` `src/farmbench/engine/livestock-ration.ts:490`,
  `heatIntakeFactor` `src/farmbench/engine/livestock-ration.ts:926`.
- Evidence class: source-verified.

## Notes

Fully functional at source level. `sizeWater` acts through `sizingShare` plus the separate flat
trough penalty (prior RF-07 narrowed), and heat intake has a live tick consumer.
