# Stage 1 — Orientation

Does the agent see which nine sections are mandatory?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Mandatory gate ids published? | Yes: V1–V9 + V13 (ten ids; V10–V12 conditional) | `src/farmbench/validity/gates.ts:287-298` |
| Strict profile set? | V1–V13 | `src/farmbench/validity/gates.ts:301-315` |
| Documented? | Yes | `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/validity.md#Publication gates` |
| Missing section behavior | Rendered as a failing gate, not skipped | `lat.md/validity.md` intro; `gates.ts:1000` |

## Trace

- Tool/schema: `ValidityGateId`, `MANDATORY_GATE_IDS`.
- Registration/availability: exported via `missingMandatoryGateIds`.
- Handler / engine mutation / scheduler: not applicable.
- Persisted state/invariants: mandatory set is a constant.
- Observation/alert: `missingEvidenceSections` output.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS`.
- Evidence class: source-verified.

Note: the prompt says "nine sections"; the code's mandatory set is ten gate
ids (V1–V9 and V13). This is a documentation/number drift, not a defect.
Verdict: **Fully functional**.
