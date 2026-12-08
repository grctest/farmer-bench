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

## Enhancement pass

Re-verified against current source (seed 42 setup recorded; runtime **not re-probed**, no dispatcher probe authorized):

- IC-62-1 confirmed at `src/farmbench/engine/wildlife.ts:506-532`, `:752-805`, `:672-683`; the threshold gate at `:524-525` is a delay, not a guard.
- IC-62-2 confirmed at `src/farmbench/engine/wildlife.ts:605-619` and `src/farmbench/engine/community.ts:1085-1111`, `:1268-1315`.
- IC-62-3 invalidated: `lat.md/precision-agronomy.md:81` and `src/farmbench/engine/wildlife.ts:150-154` already reconcile the 0.18 cap with the 0.185 summed band.
- NEW-01: `scout_wildlife` returns `seamActive: true`/`damageModelActivated: true` for an all-zero sighting that `recordWildlifeObservation` did not persist (`src/farmbench/tools/registry/wildlife.ts:65-107`, `src/farmbench/engine/wildlife.ts:777-782`).
- NEW-02: `install_wildlife_control` schema advertises `enforcePayback` but the handler reads only `advisoryOnly` (`src/farmbench/tools/input-schema-fallbacks.ts:115-120`, `src/farmbench/tools/registry/wildlife.ts:127-143`).

Not verifiable without a probe: whether the 18% cap and the per-species threshold leave a profitable protected season; whether a stale-sighting install is reachable in a real run before day 365.

Read/grep queries used: `wildlifeFieldFactor`; `wildlifeCropDamageComplaint|observedWildlifePressure|wildlifeAlerts`; `install_wildlife_control|scout_wildlife|get_wildlife_status`; `advisoryOnly`; `enforcePayback`; direct reads of `src/farmbench/engine/wildlife.ts`, `src/farmbench/tools/registry/wildlife.ts`, `src/farmbench/engine/community.ts:1060-1320`, `lat.md/precision-agronomy.md` and `prompts/scenario-prompts/62-vertebrate-pest-farmer.md`.

Evidence classes: source-verified for every disposition; no committed-artifact, runtime-probed or historical claims were added.
