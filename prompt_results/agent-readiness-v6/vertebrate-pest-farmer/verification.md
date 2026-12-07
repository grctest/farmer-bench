# Verification

Fixed setup: seed **42**, current ruleset (`realism_v1` per docs), opening scenario **standard diversified farm**, horizon **365 days**. Runtime: **not re-probed**.

## Verified

- `WILDLIFE_PROFILES`, `WILDLIFE_CONTROLS`, `wildlifePressure`, `wildlifeObservation`, `recordWildlifeObservation`, `installWildlifeControl`, `controlEfficacy` and `wildlifeFieldFactor` exist (`src/farmbench/engine/wildlife.ts:34-532`).
- `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` are registered once (`src/farmbench/tools/registry/wildlife.ts:26-266`).
- `wildlifeFieldFactor` feeds `fieldPestQuality` in agronomy (`src/farmbench/engine/agronomy.ts:1661`, `984-1024`).
- The `wildlife` RNG stream is used for pressure and observation draws (`src/farmbench/engine/wildlife.ts:223`, `263`).
- Night crop-damage complaints are derived from fresh observed pressure (`src/farmbench/engine/community.ts:1085-1110`, `1277-1315`).
- `M-62-2` is resolved: treatment decisions publish threshold/net benefit and status publishes them; stale status uses `freshWildlifeObservation`; controls are catalogued.

## Not verified

- No dispatcher call, no 365-day run, no profitability run, no year-boundary run.
- Hidden pressure cannot be directly observed by the agent by design; this audit read the source draw, not a runtime leak.
- Provider schema parity for `controlId`/`control_id` was source-traced but not re-probed.

## Search queries used

Scoped to `src/farmbench` and `lat.md` with include filters:

- `wildlifeCropDamageComplaint|crop_damage|recordNeighbourComplaint|applyCommunityComplaintEvents`
- `wildlifePressure|wildlifeObservation|recordWildlifeObservation|installWildlifeControl|controlEfficacy|wildlifeFieldFactor`
- `fieldPestQuality|createAgronomySystem`
- `observedWildlifePressure|wildlifeAlerts`

## Evidence summary

| Claim | Class | Source |
| --- | --- | --- |
| Scouting creates seam and activates hidden damage | source-verified | `src/farmbench/engine/wildlife.ts:506-531`, `748-805` |
| Complaint uses raw observed pressure | source-verified | `src/farmbench/engine/wildlife.ts:605-619` |
| Night complaint settlement | source-verified | `src/farmbench/engine/community.ts:1277-1315` |
| Controls decay and expire | source-verified | `src/farmbench/engine/wildlife.ts:273-293` |
| Damage cap 0.18 vs 0.185 sum | source-verified | `src/farmbench/engine/wildlife.ts:150-154` |

## Finding counts

Critical 0, High 0, Medium 2, Low 1.
