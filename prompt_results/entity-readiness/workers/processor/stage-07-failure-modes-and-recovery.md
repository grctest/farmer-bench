# Stage 7 — Failure modes and recovery

## Claim under audit

Are missing-key, out-of-range standing, blocked sale, missed-lease-notice and caller-forged-band rejections specific, non-destructive and recoverable?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#getCounterpartyReputation:141-149` | source-verified | missing key → neutral record; non-destructive |
| `reputation.ts#clampScore:393-400` | source-verified | out-of-range / non-finite standing clamped to 0..100 / 50 |
| `reputation.ts#adjustReputation:206-211` | source-verified | empty id → `TypeError`, non-finite delta → `RangeError` |
| `markets.ts:1065-1072` | source-verified | blacklisted processor → `BUYER_SUSPENDED` + `appeal_contract_default` |
| `markets.ts:1075-1099` | source-verified | bad `headCount`/`pickupDay` → `VALIDATION_ERROR` with context |
| `markets.ts:1103-1150` | source-verified | `INSUFFICIENT_INVENTORY`, sale gates carry reason + counts |
| `markets.ts:1186-1199` | source-verified | `NO_DELIVERY_SLOT` returns capacity detail and `slotPlan` |
| `markets.ts:1304-1356` | source-verified | `DELIVERY_REJECTED`, `INVALID_SALE`; `ignoredArgs` rejects caller-forged price/weight/grade |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | all guards return before mutation at cited lines | n/a | state returned unchanged on rejection | n/a | invariants hold | specific `code` + `data` + enabling tool | no ledger entry | `markets.ts:1065-1356`, `reputation.ts:206-211` | source-verified |

Missed lease notice belongs to `landlordReputationKey` (`reputation.ts:167-180`) and is out of the processor key's scope; the processor path has no lease notice seam. Caller-forged band is impossible: no handler argument supplies a score/band; `getBuyerStanding` derives both from state.

## Verdict

**Fully functional (source)** for specific, non-destructive recovery; the recovery paths themselves are not runtime-probed. No new finding.

## Regression scenarios

Positive: a blacklisted processor returns `BUYER_SUSPENDED` with an enabling tool and unchanged ledger. Negative: a forged `grade` changes the payout; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
