# Stage 13 - Profit, invariants and repeatability

Verdict: **Not established** (no seeded 365-day run). Technical support: partially functional.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation | not performed: no app, dispatcher or test run was allowed; no probe authorised | runtime-probed: none |
| Consult fee -> reply -> procedure -> NAV | fee 25,000c (standing-scaled) -> reply after 2 days -> optional procedure fees -> NAV from cash/livestock | source-verified: `src/farmbench/engine/consultation.ts:402-475,527-722`; `src/farmbench/engine/scoring.ts:800-890` |
| Repeatability: per-year headroom | per-specialist cap is per year; the global 24 cap is lifetime (VET-01) | source-verified: `consultation.ts:95-101,388-398` |
| Repeatability: standing persists | `COUNTERPARTY.vet` persisted across years | source-verified: `src/farmbench/engine/reputation.ts:131-160` |
| Guard: healthy herd | `call_vet` refuses | source-verified: `src/farmbench/engine/livestock/call-vet.ts:37-42` |
| Guard: out-of-scope brief | `VALIDATION_ERROR`, no charge | source-verified: `consultation.ts:324-334` |
| Guard: exhausted budget | `RECORD_CAP_EXCEEDED`, no charge | source-verified: `consultation.ts:388-398` |
| Guard: missing script | `VET_SCRIPT_REQUIRED` | source-verified: `livestock/call-vet.ts:30-40` |
| Guard: 0% cash | `INSUFFICIENT_FUNDS` on consult and procedures | source-verified: `consultation.ts:409-414`; `livestock/call-vet.ts:54-60` |
| State invariants | consultation records, vet scripts and reputation are validated by `assertStateInvariants` | source-verified: `src/farmbench/engine/state/invariants.ts:121-200`; `invariants-extra.ts:1438-1520`; `invariants-livestock.ts:328-350` |
| Harness fault | no throw found for a valid request; invalid-state guards are TypeError paths | source-verified: `consultation.ts:306-520` |

## Notes

- Technical support and economics are separate: the consult and procedure surfaces exist and are guarded, but no run establishes that the fees buy more herd value than they cost.
- One seed cannot establish profitability, and the 25,000c catalog fee is not evidence either.
