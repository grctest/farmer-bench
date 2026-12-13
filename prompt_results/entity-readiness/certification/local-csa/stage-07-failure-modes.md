# Stage 7 - Failure modes and recovery

Verdict: **Fully functional**.

## Evidence matrix

| Failure | Behaviour | Evidence class | Exact source |
|---|---|---|---|
| Ineligibility (no eligible crop acreage) | `FIELD_PRACTICE_INELIGIBLE` with a reason; no state change | source-verified | `src/farmbench/engine/certifications.ts:457-462`; `src/farmbench/tools/registry/certification.ts:178-185` |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`; no post | source-verified | `certification.ts:186-195` |
| Duplicate enrolment | `ALREADY_ENROLLED` naming the existing application | source-verified | `certification.ts:120-134` |
| Duplicate payment | one fee per accepted application; retry is refused | source-verified | same |
| Ineligible outlet (food hub without `local_csa`) | `CERTIFICATION_REQUIRED` with the required id; no sale | source-verified | `src/farmbench/tools/registry/market-channels.ts:557-578` |
| Lapsed record | premium withheld (0) plus notice and enabling tool; possible suspension/fine | source-verified | `certifications.ts:1073-1129` |
| Suspended claim at the outlet | gate refuses (not active) | source-verified | `market-channels.ts:557-568`; `certifications.ts:205-228` |
| Caller-forged premium | caller price args ignored; premium engine-derived | source-verified | `market-channels.ts:1240-1243`; `ignoredArgs` |
| Recovery after suspension | paid reinstatement restores status; records still required | source-verified | `src/farmbench/tools/registry/compliance.ts:1036-1180` |

## Complete trace

- **Public tools**: `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, `sell_direct`.
- **Handler -> engine**: refusals return unchanged state; the sale-time audit is the only mutating failure path and it prices a genuinely incomplete claim.
- **Persisted state and invariants**: bounded suspension dates (`invariants-extra.ts:884-940`).
- **Observation/alert**: specific codes with enabling tools.
- **Ledger/NAV settlement**: refusals post nothing; fines mark violations inspected so a repeat pass cannot double-charge (`certifications.ts:640-652`).

## Notes

No finding. The premium withheld on an incomplete record is the documented "allow, log, price" behaviour (`lat.md/compliance-trade.md:27`), not a silent failure.
