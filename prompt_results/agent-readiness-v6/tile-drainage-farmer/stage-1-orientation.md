# Stage 1 - Orientation (field, drainage, water ops, infrastructure status)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:60.01`), `manage_water_ops action=status`, `get_infrastructure_status` each registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | Drainage status reads `field.drainage` and projects condition, effective mm/day, service factor, outlet state/retention, waterway condition, blowout probability and `enablingTool` (`install_tile`/`repair_tile`/`manage_water`). |
| Effective | pass | Waterlogging, outlets, blowouts and inspection dues come from persisted state plus live weather. |
| Observable / recoverable | pass | Enabling tool is named per field (resolved L-63-1: `projectFieldBlocks` populates drainage fields from `field.drainage`). |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Engine reads: `effectiveDrainageCoefficientMmPerDay`, `controlledDrainageRetention`, `stormTileBlowoutProbability`, `slopePctForField`.
- Observation: `projectFieldBlocks`, `projectAssetWatch`.
- Ledger/NAV: none.

## Notes

No defect found.
