# Findings and fixes - risk-first insurance farmer

Source-only audit; no runtime probe. F16-01/F16-02 are treated as resolved per the prompt; the two findings below are verified in current source and overlap older-scenario ids where noted.

## F16-03 (Medium) - Non-crop underwriter inspection is not agent-operable

- Claim (source-verified): `underwriterInspection` (`src/farmbench/engine/non-crop-insurance.ts:272`) is reached only through `inspectNonCropPolicy` (`:303`, call at `:323`), which has no tool entry and no Night caller. Same defect as INS-02 in the non-crop-asset-insurance audit.
- Effect: the risk-first agent cannot satisfy or trigger the inspection gate on an asset policy.
- Fix: register an inspection action on `enroll_non_crop_policy`/`get_non_crop_insurance` (or the Night insurance pass) that calls `inspectNonCropPolicy` and persists `nonCropInspectionKey`.
- Positive regression: uninspected policy reports the requirement and the new enabling tool, and inspecting writes a dated record that clears it.
- Negative regression: a second inspection in the same year is refused and the record survives the year boundary.

## F16-04 (Medium) - An escalated incident resets to `open` after a response

- Claim (source-verified): `respondToIncident` writes `status: contained ? 'contained' : 'open'` (`src/farmbench/engine/emergency-response.ts:500`); the 1.5x late cost applies only while `status === 'escalated'` (`:459`). Same defect as F113-01.
- Effect: one non-final response erases the escalation, so later actions are under-priced and the incident history misstates lateness.
- Fix: keep the escalated status until containment, e.g. `status: contained ? 'contained' : incident.status`.
- Positive regression: after responding to an escalated incident, the next action still costs 1.5x and the status remains escalated.
- Negative regression: a fresh open incident prices at 1x and becomes contained only after all playbook actions.
