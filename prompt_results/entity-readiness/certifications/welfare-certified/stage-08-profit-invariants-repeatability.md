# Stage 8 — Profit, invariants and repeatability (`welfare_certified`)

**Verdict: Not verifiable at runtime (technical support partially functional).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Fee | `certification.ts:151-190` | source-verified | `1,500¢×acres`, one ledger entry |
| Premium | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | zero in-run (CER-09) |
| Invariants | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | each tick |
| NAV/scoring | `scoring.ts:629-640` | source-verified | applying status adds 0 NAV; certified adds fee |
| Persistence | `certifications.ts#certificationStatusFromState:104-130` | source-verified | status derived from persisted dates |

## Complete trace

Fee → ledger → cash; premium zero in-run; status → NAV. **Technical = partially functional; economics = in-run impossibility source-verified, runtime profitability not probed.** No runtime-probed evidence.
