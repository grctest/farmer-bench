# Stage 8 — Profit, invariants and repeatability (`organic`)

**Verdict: Not verifiable at runtime (technical support partially functional).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Fee / compliance cost | `certification.ts:151-190` | source-verified | `3,000¢×acres`, single balanced ledger entry |
| Premium received | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | 0 in-run (unreachable); prorated if prior-year certified |
| Invariants | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | each tick |
| NAV/scoring | `scoring.ts:629-640,700,1043` | source-verified | `certificationNavCents` adds fee for certified, subtracts when suspended |
| Status persistence | `certifications.ts#certificationStatusFromState:104-130` | source-verified | derived from persisted `certifiedAt`/`suspendedUntil*` |

## Complete trace

Fee → ledger → cash; premium → sale price; status → NAV/scoring. Second season structurally persists applications/records. **Technical = partially functional; economics = an in-run impossibility is source-verified, runtime profitability not probed.** No runtime-probed evidence.
