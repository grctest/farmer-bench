# Findings and fixes - vertebrate-pest-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| M-62-1 | Medium | A paid scouting observation activates seeded wildlife damage with no control installed, and the hidden pressure driving the loss is still not exposed. | **source-verified**: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` returns 1 only while `field.wildlife === undefined` (or the field is unplanted); `#recordWildlifeObservation` creates the seam on a paid scout; `#wildlifeObservation` returns a noisy estimate of the hidden `wildlifePressure`. | Make damage independent of the observation seam (apply pressure whenever a crop is vulnerable, with observations only improving information), or don't create the damage-bearing seam from scouting alone. Publish a bounded pressure band (e.g. observed ± noise) so the agent can act on the loss it can see. | Positive: scouting a field does not change yield versus an unscouted field with the same seed. Negative: current code makes the scouted field lose yield that the unscouted one keeps. |

## Resolved items re-checked (not re-reported)

- M-62-2: `wildlifeTreatmentDecision` returns real treat/threshold/net-benefit fields, `get_wildlife_status` publishes them and `install_wildlife_control` accepts `enforcePayback` (stages 3-4).
- Stale status pressure: `freshWildlifeObservation` backs the status read (stage 1).
- Hidden catalogue: `WILDLIFE_CONTROLS` is published (stage 3).
