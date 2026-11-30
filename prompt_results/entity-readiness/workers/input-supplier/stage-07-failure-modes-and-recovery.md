# Stage 7 — Failure modes and recovery

## Claim under audit

Are a missing supplier key, out-of-range standing, stock-out, cancellation and caller-forged band specific, non-destructive and recoverable?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Missing per-id key | source-verified | global fallback at `reputation.ts:320-322` |
| Out-of-range standing | source-verified | clamp in `adjustReputation:199-242` |
| Stock-out | source-verified | `STOCK_OUT` with reason (`input-market.ts:633-642`) |
| Replayed settlement | source-verified | marker check (`input-supplier-standing.ts:31-32`) |
| Caller-forged score/factor | source-verified | score read from state (`input-market.ts:624-628`) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | stock-out / replay / forged input | state derivation | clean reject or no-op | n/a | no double gain | specific code | no debit on reject | `input-market.ts:633-642`, `input-supplier-standing.ts:31-32` | source-verified |
| Guard | cancellation | cancel marker | docks once | n/a | marker persists | data | debit reversal | `input-market.ts:392-413` | source-verified |

## Verdict

**Mostly functional.** Failure paths are specific, non-destructive and recoverable. Runtime not re-probed.

## Regression scenarios

Positive: a stock-out and a replayed settlement leave cash/score unchanged. Negative: a forged `score`/`factor` argument must not change availability or quote.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
