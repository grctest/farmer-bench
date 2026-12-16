# Conservation-lease farmer — agent readiness audit (v6)

**Persona:** land-income landlord. Edge is annual non-crop revenue: hunting leases and conservation easements, duties honoured, clawbacks accepted.
**Assigned prompt:** `prompts/scenario-prompts/78-conservation-lease-farmer.md`

**Verdict: Partially functional.**
- Technical support: the four land-enterprise tools are registered and the payment/duty/clawback lifecycle runs at Night. A same-year enroll/terminate/re-enroll cycle mints cash (only 20% clawback), and partial-acre conservation enrollments leave the enrolled acres croppable.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `landEnterpriseToolEntries` → `land-enterprises.ts` → Night `advanceLandEnterpriseNight` (events system) → observation/alerts → ledger/NAV → `assertLandEnterpriseState`.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Enrollment | partially functional | [stage-2-enrollment.md](stage-2-enrollment.md) |
| 3 | Cropping stop | partially functional | [stage-3-cropping-stop.md](stage-3-cropping-stop.md) |
| 4 | Notices and duties | fully functional | [stage-4-notices-duties.md](stage-4-notices-duties.md) |
| 5 | Termination and expiry | partially functional | [stage-5-termination-expiry.md](stage-5-termination-expiry.md) |
| 6 | Opportunity cost | fully functional | [stage-6-opportunity-cost.md](stage-6-opportunity-cost.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| CL-1 | Critical | A field can enroll, terminate and re-enroll in the same year to mint cash each cycle: termination removes the record and only claws back 20%, while the duplicate guard only sees active entries | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `#terminateLandEnterprise`, `#EARLY_EXIT_CLAWBACK_SHARE` |
| CL-2 | High | Partial-acre conservation enrollment stays croppable: `enterpriseUse` is stamped only when every acre is committed, and harvest is not gated | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (lines ~250-260), `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField` |
| CL-3 | Low | `landEnterpriseNavBucket` is published only as `breakdown.landEnterpriseReceivable` and excluded from the NAV total, while `lat.md/scoring.md` describes it at par | `src/farmbench/engine/scoring.ts#assembleNav`, `#NAV_BUCKET_BASES` |

No prior finding was confirmed resolved; all remain at their current owners. See [verification.md](verification.md).
