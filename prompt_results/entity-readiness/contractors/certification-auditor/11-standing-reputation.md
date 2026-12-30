# 11. Standing and reputation

**Stage verdict: PASS with an explicit flag — certification is standing-neutral beyond the premium.**

`resolveCertificationSale`, `apply_certification`, `log_certification_record`, `suspendCertification` and `reinstateCertification` never read or write buyer/regulator standing or reputation bands. A suspension writes a `certification_fraud` compliance violation, but `settleCertificationFraudFines` marks it `inspected: true` immediately, so the Night inspection lottery's `recordViolationReputation` branch is not reached for it and `regulatorStandingView` shows no open violation. Suspension affects the `food_hub` channel only through the `requires_certification` gate (for `local_csa`), not through standing.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Premium path is standing-neutral | No reputation/standing call in `certificationPremiumPct` or `resolveCertificationSale` | `certifications.ts` | source-verified |
| Buyer standing | Direct-channel standing scales the channel base price before the certification percentage; it never overrides or scales the certification premium itself | `market-channels.ts`; `direct-channels.ts#directSalePriceCents` | source-verified |
| Suspension violation | `recordViolation({kind: 'certification_fraud'})` appends a violation; `settleCertificationFraudFines` marks it inspected and fines it | `certifications.ts#settleCertificationFraudFines` | source-verified |
| Reputation caller | `recordViolationReputation` is only called by compliance sweeps and the inspection lottery; an inspected fraud violation is skipped, so no reputation move | `finance/compliance-night.ts:107`; `reputation.ts` | source-verified |
| Regulator view | `regulatorStandingView` counts only uninspected violations; a certification fine is inspected, so `openViolations` stays 0 | `reputation.ts:490-512` | source-verified |
| Channel visibility | Suspension blocks `food_hub` for `local_csa` via the channel `requires_certification` gate; spot, elevator, forage and other outlets simply pay no premium | `market-channels.ts:591-613` | source-verified |
| Pollinator / apiary | The catalog says no apiary-standing effect is simulated; no caller found | `certifications.json` description; `certifications.ts` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | No standing fields in the certification readout |
| Reachable | PASS | source-verified | n/a |
| Executed | PASS (source-read) | source-verified | No caller found |
| Effective | PASS (neutral) | source-verified | Standing is unaffected by certification |
| Observable | PASS | source-verified | Regulator standing stays unchanged after a certification fine |
| Settled/durable | PASS | source-verified | No standing state written |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |

**Flag:** any claim that certification lifts reputation or buyer standing is not implemented. The only certification effect on a channel is the outlet requirement gate (`food_hub` → `local_csa`) and the premium.
