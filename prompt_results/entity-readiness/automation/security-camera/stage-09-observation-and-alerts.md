# Stage 9 — Observation and alerts (`security_camera`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status exposes camera/deterrence | `operations.ts#get_automation_status` (961–965) | source-verified |
| Alerts have live callers | `observe-views.ts` (2695, 2656), `operations.ts` (960, 1039) | source-verified |

## Complete trace

`get_automation_status` reports condition, `serviceDue`, `wornOut`, `totalLoadKw`, `loadWithinBackup`, `service`, `conditionAlerts`, plus `security.camerasPowered`, `theftDeterrenceFactor` and a note explaining the indirect theft-night seam (941–965). The stale "test-only caller" claim is refuted for `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` — all have production callers in `operations.ts` and `observe-views.ts`. Note: condition alerts exist but, per C-F1, never fire for the camera because it never wears. Evidence: source-verified; runtime not probed.

No finding for this stage.
