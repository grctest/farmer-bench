# Stage 7 - Failure modes and recovery

Verdict: **Fully functional**: each enumerated failure is specific, non-destructive and recoverable without minting cash.

## Evidence matrix

| Failure | Behaviour | Evidence class | Exact source |
|---|---|---|---|
| Ineligibility (no grazing/forage) | `FIELD_PRACTICE_INELIGIBLE` with a reason naming the missing practice; no state change | source-verified | `src/farmbench/engine/certifications.ts:414-429`; `src/farmbench/tools/registry/certification.ts:178-185` |
| Ineligibility (no eligible acreage) | `FIELD_PRACTICE_INELIGIBLE`, reason `certification requires acreage of an eligible crop` | source-verified | `certifications.ts:457-462` |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` and the required cents; no ledger post | source-verified | `certification.ts:186-195` |
| Duplicate enrolment | `ALREADY_ENROLLED` naming the existing application; no second fee | source-verified | `certification.ts:120-134` |
| Duplicate payment | fee posts once per accepted application; a retry hits `ALREADY_ENROLLED` | source-verified | same |
| Lapsed record | premium withheld (0) plus `CERTIFICATION_PREMIUM_WITHHELD` notice and enabling tool; Night audit may suspend and fine | source-verified | `certifications.ts:1073-1129`; `certification.ts:1204-1215` observation |
| Missed audit | skipped draw is recorded, not treated as a pass; suspension is 365 days then lapses by clock | source-verified | `certifications.ts:749-785`, `:85-93` |
| Ineligible crop/outlet | no active definition covers the crop or outlet -> premium 0, sale proceeds | source-verified | `certifications.ts:195-202`, `:1003-1015` |
| Caller-forged premium | caller price args ignored; premium is engine-derived | source-verified | `markets.ts:853-860`; `market-channels.ts:1240-1243`; `ignoredArgs` in `markets-tool-sell-spot.ts:915-920` |
| Suspension recovery | paid `reinstate_certification` restores status immediately; records still required | source-verified | `src/farmbench/tools/registry/compliance.ts:1036-1180`; `certifications.ts:913-954` |

## Complete trace

- **Public tools**: `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, plus the sale tools.
- **Handler -> engine**: refusals return the unchanged state; the only mutating failure path is the audit at sale time, which suspends and fines a genuinely incomplete claim.
- **Persisted state and invariants**: refusals leave `extendedSystems.certifications` untouched; a suspension persists bounded dates (`invariants-extra.ts:884-940`).
- **Observation/alert**: refusal codes carry `enablingTool` where an action exists; premium withholding posts a notice (`certifications.ts:1108-1123`).
- **Ledger/NAV settlement**: refusal posts nothing; a fraud fine posts once per caught audit (`settleCertificationFraudFines` marks violations inspected, `certifications.ts:640-652`), so a repeat Night pass cannot double-charge.

## Notes

One caveat rather than a finding: a sale attempt with incomplete records can itself trigger the audit draw (and thus a fine) even when the sale later fails for an unrelated reason in handlers that keep `certificationOutcome.state`. This prices the false claim rather than minting money, so it is not graded as a defect; a market-facing audit on claim use is the documented design (`lat.md/compliance-trade.md:27`).
