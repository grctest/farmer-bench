# Stage 8 — Profit, invariants and repeatability (`organic_transitional`)

**Verdict: Not verifiable at runtime (technical support partially functional).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Fee | `certification.ts:151-190` | source-verified | `1,500¢×acres`, single ledger entry |
| Premium | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | 9% effective, record-gated, prorated |
| Invariants | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | each tick |
| NAV/scoring | `scoring.ts:629-640` | source-verified | certified application adds fee to NAV; suspended subtracts |
| Persistence | `certifications.ts#certificationStatusFromState:104-130` | source-verified | records/status persist in state |

## Complete trace

Fee → ledger → cash; premium → sale price; status → NAV. Second season structurally persists status/records. **Technical = partially functional; economics = not verifiable.** No runtime-probed evidence.
