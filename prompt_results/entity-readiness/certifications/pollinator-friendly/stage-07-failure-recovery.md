# Stage 7 — Failure modes and recovery (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Failure | Refusal / consequence | Source symbol | Non-destructive? |
|---|---|---|---|
| Ineligible practice | `FIELD_PRACTICE_INELIGIBLE` | `certification.ts#apply_certification:143-150` | Yes, unchanged state |
| Unreachable transition | `CONFIRM_REQUIRED` (or fee with `confirm:true`) | `certification.ts:122-142` | Yes unless confirmed |
| Duplicate enrolment | `ALREADY_ENROLLED` | `certification.ts:85-99` | Yes |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `certification.ts:151-157` | Yes |
| Missing/uncorroborated record | `VALIDATION_ERROR` | `log_certification_record:264-293` | Yes |
| Unknown application id | `UNKNOWN_CERTIFICATION` | `log_certification_record:327-333` | Yes |
| Missed record at sale | premium zero + `CERTIFICATION_PREMIUM_WITHHELD` | `certifications.ts:1006-1029` | Yes; no cash minted |
| Caught audit | suspension + fraud violation + fine (cash/payable) | `certifications.ts:659-676`, `510-574` | Consequential, balanced |
| Caller-forged premium | no caller argument for premium/status | `certificationPremiumPct:223-266` | No forgery path found |
| Duplicate premium payment | per-sale price adjustment inside the sale handler; no separate premium posting | `markets.ts:609-644`, `markets-tool-sell-spot.ts:336-346` | No second posting found |

## Complete trace

- **Exposed / reachable:** all refusals are returned from live handlers before any mutation; the order in `apply_certification` is definition → duplicate → acres → unreachable → practice → cash → posting (`certification.ts:75-190`). An agent can satisfy each gate from state-derived reads (`get_certifications`, `get_advice`) without hidden values.
- **Executed:** every early return passes the original `state` through unchanged. The only mutation is the single balanced fee posting plus the application append (`158-190`).
- **Effective:** a lapsed record at sale does not silently pay: `paidPct` is zero when records are incomplete (`certifications.ts:980-1006`) even if the seeded audit misses. A caught audit adds a 365-day suspension (`suspendCertification:774-797`) and a fine whose unpaid portion becomes `accounts_payable` (`510-574`).
- **Recovery:** `reinstateCertification` lifts a same-season suspension and recomputes derived status (`certifications.ts:819-860`); the next enabling tool for an incomplete claim is `log_certification_record` (`certification.ts:418-427`). A rejected enrolment can be retried after the missing acreage/practice/cash condition is met.
- **Unreachable-path caveat:** the most important failure for this entity — "enrol, keep records, claim premium in one season" — has no recovery at all: `CONFIRM_REQUIRED` cannot be overridden into eligibility because `certifiedAt` remains ~730 days out even with `confirm:true` (`PF-01`).

## Verdict

**Partially functional.** Individual guard paths are specific, non-destructive and recoverable. The dominant in-horizon failure (multi-year transition) is not recoverable by any tool argument.
