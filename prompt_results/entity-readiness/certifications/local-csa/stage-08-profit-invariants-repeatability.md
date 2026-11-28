# Stage 8 — Profit, invariants and repeatability (`local_csa`)

**Verdict: Not verifiable at runtime (technical support partially functional).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Fee | `certification.ts:151-190` | source-verified | `800¢×acres`, one ledger entry |
| Premium | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | 12% effective at `food_hub`, record-gated, prorated |
| Invariants | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | each tick |
| NAV/scoring | `scoring.ts:629-640` | source-verified | certified adds fee; suspended subtracts |
| Persistence | `certifications.ts#certificationStatusFromState:104-130` | source-verified | status from persisted dates |

## Complete trace

Fee → ledger → cash; premium → sale price at restricted outlet; status → NAV. Second season structurally persists. **Technical = partially functional; economics = not verifiable.** No runtime-probed evidence.
