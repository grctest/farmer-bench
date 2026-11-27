# Stage 1 — Orientation

Intent: does the agent see which nine sections are mandatory and how completeness maps to publication?

## Docs vs source (source-verified)

| Claim | Class | Evidence |
|---|---|---|
| Nine sections V1–V9, conditional V10 | source-verified | `lat.md/validity.md:9-11`; `gates.ts#ValidityGateId:17-27`, `GATE_NAMES:174-185`. |
| All sections optional in the shape | source-verified | `gates.ts#ValidityEvidence:149-166` — every field `?`; comment "missing evidence fails closed, never passes". |
| Completeness requires present + passing | source-verified | `lat.md/validity-evidence.md:53`; `evidence.ts#validityEvidenceComplete:81-87` (`report.publishable && results.length >= 9`). |
| Public agent can query completeness | source-verified | `src/farmbench/public/ops-validity.ts:8-15` exports `validityEvidenceComplete` and `missingEvidenceSections`. |

## Works / broken
The nine-section contract is discoverable in docs and the public facet exports the two helpers. However, there is no dispatcher tool or observation field that reports section presence; the agent must call the library directly. `ValidityEvidenceInput` (`evidence.ts:29-45`) uses flat keys (`golden`, `referencePolicy`, `outcomes`, …), whereas `ValidityEvidence` uses `v1`..`v10` — two shapes the agent must distinguish.

## Fix
Add `get_validity_evidence_status` to the public tool surface returning `missingEvidenceSections()` and each section's presence; document the input-shape vs evidence-shape distinction in `lat.md/validity-evidence.md`.
