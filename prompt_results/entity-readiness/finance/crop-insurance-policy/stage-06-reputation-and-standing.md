# Stage 6 — Reputation and standing — crop insurance policy

Verdict: **Not supported**. The insurance service is explicitly standing-neutral; no insurance handler reads a reputation score and `COUNTERPARTY` has no insurance key. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Insurance adjuster declared standing-neutral | source-verified | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-68` (`standingNeutral: true`) | reproduces CI-04 |
| No insurance reputation consumer | source-verified | grep of insurance registry/engine for `getReputationScore` | present |
| Multipliers exist but not for insurance | source-verified | `reputation.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_insurance_status` (no standing-derived term field) |
| Exact schema | no rating/standing field influences insurance enrollment |
| Registration / availability | insurance domain |
| Handler | enrollment uses catalog premium and subsidy, not reputation |
| Engine mutation | no standing effect on policy |
| Scheduler/Night caller | none for standing |
| Persisted state / invariants | reputation state independent of insurance |
| Observation / alert | status discloses neutral descriptor only through docs, not tool |
| Ledger / NAV settlement | premium unaffected by standing |
| Exact source symbols | `INSURANCE_ADJUSTER_SERVICE`, `reputation.ts#COUNTERPARTY` |
| Evidence class | source-verified |

## Findings raised here
CI-04 (Low, source-verified, open): prompt stage 6 expectation (reputation moves insurance terms) is not implemented; update doc or add a live standing-linked premium seam.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
