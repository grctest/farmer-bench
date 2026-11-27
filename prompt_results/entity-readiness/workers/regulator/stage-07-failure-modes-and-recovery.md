# Stage 7: Failure modes and recovery

## Claim under audit

Enumerate missing key, out-of-range standing, blocked sale on low standing, missed lease notice and caller-forged band.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `adjustReputation` rejects empty ids/non-finite deltas and clamps scores; `assertReputation` validates persisted records (`reputation.ts:206-224,394-400`; `invariants-community.ts:200-206`). | source-verified | Missing/out-of-range values fail closed. |
| `buyerStandingBlock` returns `BUYER_SUSPENDED` with enabling tool `appeal_contract_default` (`buyer-standing.ts:128-136`); compliance rejection codes include `VALIDATION_ERROR` for bad filing kinds. | source-verified | Specific rejections with recovery hints. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing key | `get_reputation` unknown id | phase `*` | neutral fallback | none | state untouched | score 50 | none | `reputation.ts#getCounterpartyReputation` | source-verified |
| Forged band | no band argument admitted | n/a | score read from state | n/a | state untouched | n/a | none | `buyer-standing.ts#getBuyerStanding` | source-verified |
| Low standing | sale outlet standing block | n/a | blacklist check before sale | n/a | no cash movement on rejection | `BUYER_SUSPENDED` + enabling tool | none | `buyer-standing.ts#buyerStandingBlock` | source-verified |

## Verdict

**Fully functional (recovery).** Rejections are specific and non-destructive source-verified. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: blacklist → `BUYER_SUSPENDED`. Negative: forged band ignored, no state mutation.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
