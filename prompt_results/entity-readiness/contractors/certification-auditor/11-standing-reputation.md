# Stage 11 - Standing and reputation

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Verify whether certification moves buyer standing or reputation bands; if it is
standing-neutral beyond the premium, flag it explicitly. Any claimed standing
effect needs a live caller, and a suspension must visibly affect a channel where
documented.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Enrollment moves no standing | `src/farmbench/engine/certifications.ts` has no reputation import; `apply_certification` writes only ledger, cash and certifications (`registry/certification.ts:221-230`) | source-verified |
| Premium moves no standing | Sale handlers apply the welfare/buyer multipliers separately; certification itself never calls `adjustReputation` | source-verified |
| Fraud suspension moves no standing | `recordViolation` only appends a violation (`compliance.ts:1064-1098`); the Night lottery would call `recordViolationReputation` for uninspected violations (`finance/compliance-night.ts:106-108`), but `settleCertificationFraudFines` marks the certification violations `inspected: true` (`certifications.ts:701-713`), so the lottery can never catch them | source-verified (CERT-17) |
| Reinstatement moves no standing | The tool posts a fee and clears the suspension (`registry/compliance.ts:1129-1186`) | source-verified |
| Suspension visibly affects a channel | The food-hub channel requires an active `local_csa` application (`market-channels.ts:556-579`); a suspended local_csa fails that gate. For other programs no channel gate exists. | source-verified |
| Standing cannot override a certified price | Buyer standing is applied to the base quote before the certification multiplier (e.g. `markets-tool-sell-spot.ts:457-476`, `:691-697`) | source-verified |
| Apiary standing is neutral to pollinator premium | `tests/unit/entity-readiness/contractors-certification-auditor.test.ts` CA-07 asserts the premium is unchanged by beekeeper standing; source: `certificationPremiumPct` reads only applications | committed-artifact; source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `get_certifications`, `sell_direct`, `reinstate_certification`, `get_market_standing`/`get_reputation` (standing reads) | source-verified |
| Exact schema | No standing argument on any certification tool | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | Certification tools; sale handlers; compliance reinstate | source-verified |
| Engine mutation | None in `src/farmbench/engine/reputation.ts` from certification; only the sale handlers' own welfare/standing functions | source-verified |
| Scheduler/Night caller | `inspectionLotteryNight` would apply a regulator hit to uninspected violations, but certification fraud is pre-marked inspected | source-verified |
| Persisted state and invariants | `reputation.counterparties`, `violationMarks`; certification violations carry `inspected: true` after the fine | source-verified |
| Observation / alert | Buyer-standing slice (`observe-views.ts:1747-1788`); no certification standing row | source-verified |
| Ledger / NAV settlement | None for standing; premium is price-only | source-verified |
| Exact source symbols | `src/farmbench/engine/reputation.ts#recordViolationReputation`, `#adjustReputation`; `certifications.ts#settleCertificationFraudFines` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Pass, with standing-neutrality explicitly flagged.** Certification is
standing-neutral beyond the premium: enrolling, certifying, being suspended for
fraud and reinstating move no buyer, processor or regulator band. The one
standing-adjacent path - the Night inspection lottery's regulator hit for an
uninspected violation - cannot reach certification fraud because the fine
settlement marks the violation inspected in the same tick. The only channel
that visibly reacts to suspension is the food-hub `local_csa` gate. If
neutrality is intended (as it is for the accountant and dealer), it should be
stated in the program description; if not, the fraud violation should carry a
standing hit (CERT-17).
