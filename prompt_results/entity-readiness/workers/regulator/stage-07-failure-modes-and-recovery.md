# Stage 7 — Failure modes and recovery

## Claim under audit

Are missing-key, out-of-range standing, blocked sale, missed-lease-notice and caller-forged-band rejections specific, non-destructive and recoverable?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#getCounterpartyReputation:141-149` | source-verified | missing key → neutral record, non-destructive |
| `reputation.ts#clampScore:393-400` | source-verified | out-of-range/non-finite → clamped 0..100 / 50 |
| `reputation.ts#adjustReputation:206-211` | source-verified | empty id → `TypeError`; non-finite delta → `RangeError` |
| `buyer-standing.ts#buyerStandingBlock:129-136` | source-verified | blacklisted buyer → `BUYER_SUSPENDED` + `appeal_contract_default` |
| `compliance.ts:354-364` | source-verified | penalty notice names requirement, days late and amount |
| `reputation.ts:212-222` | source-verified | regulator negative-delta suppression branch (dead — R-01) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | input validation + clamp + structural blocks | n/a | returns unchanged state on rejection | n/a | invariants hold | specific `code`/notice + enabling tool | no unbalanced ledger | `reputation.ts:206-222`, `buyer-standing.ts:129-136` | source-verified |

Caller-forged band is impossible: `getBuyerStanding` derives score/band/factors from persisted state; no sale tool accepts a regulator score. Missed lease notice is a landlord-seam concern (`landlordReputationKey`), out of regulator scope. The one unsafe guard is R-01 (repeated same-day hit), which is non-destructive to state integrity but over-penalizes.

## Verdict

**Partially functional (source)** — guards are specific and non-destructive; R-01 remains. Runtime not re-probed.

## Regression scenarios

Positive: an empty counterparty id throws `TypeError` with no state change. Negative: a repeated same-day violation over-penalizes; test must fail after R-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
