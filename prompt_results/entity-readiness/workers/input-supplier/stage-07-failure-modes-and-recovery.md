# Stage 7 — Failure modes and recovery

## Claim under audit

Are missing-key, out-of-range standing, blocked purchase, missed notice and caller-forged-band rejections specific, non-destructive and recoverable?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#getCounterpartyReputation:141-149` | source-verified | missing key → neutral record, non-destructive |
| `reputation.ts#clampScore:393-400` | source-verified | out-of-range/non-finite → 0..100 / 50 |
| `reputation.ts#adjustReputation:206-211` | source-verified | empty id → `TypeError`; non-finite delta → `RangeError` |
| `input-market.ts:630-638` | source-verified | `STOCK_OUT` with reason, no mutation |
| `input-market.ts:640-660` | source-verified | seeded supplier strike with actionable context |
| `input-market.ts:618-619` | source-verified | caller `supplierStockUnits` ignored |
| `input-supplier-standing.ts:31` | source-verified | duplicate marker → zero delta, non-destructive |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | validation + clamp + stock/strike checks | n/a | returns unchanged state on rejection | n/a | invariants hold | specific `code` + reason | no ledger/score mutation | `input-market.ts:630-660`, `reputation.ts:206-211` | source-verified |

Caller-forged band is impossible: score/band/factors come from persisted state; no purchase tool accepts a score. Missed lease notice is a landlord concern (`landlordReputationKey`), out of supplier scope. All observed guards are specific and non-destructive.

## Verdict

**Fully functional (source)** for specific, non-destructive recovery. Runtime not re-probed. No new finding.

## Regression scenarios

Positive: a `STOCK_OUT` order leaves ledger and standing unchanged. Negative: a forged `supplierStockUnits` changes fill; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
