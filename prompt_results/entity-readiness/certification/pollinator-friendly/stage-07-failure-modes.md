# Stage 7 - Failure modes and recovery

Verdict: **Fully functional**.

## Evidence matrix

| Failure | Behaviour | Evidence class | Exact source |
|---|---|---|---|
| Ineligibility (no covered-crop field) | `FIELD_PRACTICE_INELIGIBLE` with a reason; no state change | source-verified | `src/farmbench/engine/certifications.ts:430-445`; `src/farmbench/tools/registry/certification.ts:178-185` |
| Ineligibility (no low-drift ticket or habitat) | `FIELD_PRACTICE_INELIGIBLE` naming the requirement | source-verified | `certifications.ts:446-455` |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`; no post | source-verified | `certification.ts:186-195` |
| Duplicate enrolment | `ALREADY_ENROLLED` naming the existing application | source-verified | `certification.ts:120-134` |
| Lapsed record | premium withheld plus notice and enabling tool; possible suspension/fine | source-verified | `certifications.ts:1073-1129` |
| Ineligible crop | no covering definition -> premium 0; sale proceeds | source-verified | `certifications.ts:195-202`, `:1003-1015` |
| Caller-forged premium | caller price args ignored | source-verified | `src/farmbench/tools/registry/markets.ts:853-860`; `market-channels.ts:1240-1243` |
| Recovery after suspension | paid reinstatement restores status | source-verified | `src/farmbench/tools/registry/compliance.ts:1036-1180` |

## Complete trace

- **Public tools**: `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, sale tools.
- **Handler -> engine**: refusals return unchanged state; the sale-time audit is the only mutating failure path.
- **Persisted state and invariants**: bounded suspension dates (`invariants-extra.ts:884-940`).
- **Observation/alert**: specific codes with enabling tools.
- **Ledger/NAV settlement**: refusals post nothing; fines mark violations inspected (`certifications.ts:640-652`).

## Notes

No finding. PF-01 concerns the strength of the enrolment gate, not the failure paths.
