# Stage 2 — Assemble (partial input)

Verdict: works (fails closed). Evidence: source-verified + runtime-probed.

`evidence.ts#buildValidityEvidence:52-87` spreads a section only when its input is defined; absent V1–V5/V8 are not defaulted or invented. `ValidityEvidence` marks all sections optional (`gates.ts:152-168`), and `evaluateValidityGates:194-246` calls `missing()` for each absent section.

Probe (inline module call): `buildValidityEvidence({exploits:{total:1,passed:1,confirmedScoreBreaking:0}})` → keys `["v6"]`; `validityEvidenceComplete(ev)=false`; `missingEvidenceSections(ev)=["V1","V2","V3","V4","V5","V7","V8","V9"]`. No cash, state or archive mutation occurs in assembly.
