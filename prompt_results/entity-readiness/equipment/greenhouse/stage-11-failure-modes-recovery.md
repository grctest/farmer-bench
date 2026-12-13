# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified).

## Claim under test

Duplicate enable, out-of-range setpoint, controller fault, disease outbreak, invalid beneficial release, flood-damaged structure and double sale each need a specific non-destructive code and a recovery path (disable/re-enable, correct setpoint, repair, release the right beneficial, protect, re-list). Invariants must prevent a climate seam from being sold as a structure, prevent double sale of a protected structure, and keep crop and energy state consistent across a tick.

## Matrix

| Failure | Rejection | Recovery | Evidence |
|---|---|---|---|
| Duplicate enable | `ALREADY_CONTAINED` | use the existing seam | greenhouse-climate.ts 124-127 |
| Enable without cover | `PREREQUISITE` | build_protected_structure | 118-124 |
| Out-of-range setpoint | `VALIDATION_ERROR` (2-40 C, 30-95% RH) | correct the value | 195-213 |
| Controller fault | `CONTROLLER_FAULT` for the faulted component; fault published | manage_greenhouse action=service (2,500c) or wait | 178-196, 610-663 |
| Disease outbreak | humidity factor > 1 reduces yield; alerts | vent, lower humidity, beneficials | 215-320; agronomy 1694-1701 |
| Invalid beneficial | `INCOMPATIBLE_BENEFICIAL`, `VALIDATION_ERROR`, `NO_ACTIVE_CROP`, `ENABLING_TOOL_REQUIRED`, `DUPLICATE_RELEASE`, `RECORD_CAP_EXCEEDED` | choose a compatible species after enabling | greenhouse.ts 140-230 |
| Flood-damaged structure | condition falls, storm notice | protect_flood_assets, repair_structure | infrastructure-assets.ts |
| Double sale | structure removed; second sale unknown id | none needed | structures.ts 165-167 |

## Invariants

- `assertStateInvariants` (`state/invariants.ts` 121) validates field references, structure ids and money; the protected-structure list and field cover are validated by protected-cultivation checks.
- The climate seam is not in `state.structures`, so it cannot be sold as an asset.
- Rejections return the original state (setpoint/beneficial/duplicate paths).

## Notes

- G2-04's disable path leaves an asset behind, but it does not corrupt state or permit a double sale.
