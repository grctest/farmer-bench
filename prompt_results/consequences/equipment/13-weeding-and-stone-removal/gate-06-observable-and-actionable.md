# Gate 6 - Observable and actionable

`weedManagementAlerts`, field/scouting observations, `get_machinery_status` and
`get_upkeep` disclose cause, ids, deadline and recovery in time.

## Verified (source-verified)

- `weedManagementAlerts` publishes seedbank, same-mode resistance and carryover alerts with `scout_field`/`get_crop_guide`.
- Field status publishes `hoeInjuryRisk` before the pass (`observe-views.ts:2961`).
- Post-pass `WEED_PASS_INJURY` and `WEED_RESISTANCE_STAMPED` notices name cause, resulting `sprayDamage`/factor and an enabling tool.
- `WEED_TOOL_REJECTED` names the decision detail and `spray_field`.
- `STONE_PICK_POOR_CONDITION` names the conditions and `manage_work_windows`.
- Harvest summary/report carries `bruisePct`, stone-related dockage and `stoneLoad` context.
- Machinery status shows condition, service due and calibration.

## Gaps

- No notice or projection for the zoned path's missing consequences (F2).
- Calibration is refused, so no stale-depth alert exists for these implements (F3).

## Verdict

Actionable for implemented losses.
