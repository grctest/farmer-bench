# Verification — market analyst (re-run 3)

## Method

Source-first re-audit of the single `market_analyst` provider. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of current `src/` following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| Analyst profile 0.60 / 0.10 / 50,000¢ / 1-day / 0.25h / no conflict | `info-network.ts#PUBLISHED_ADVICE_SOURCES:115-123` | source-verified | Confirmed |
| All seven topics grounded in state | `market-advice.ts#adviceTopicTruth:213-284` | source-verified | Confirmed |
| Only `price` topic can move a sale | `market-advice.ts#adviceSalePriceMultiplier:438-455`; `markets-tool-sell-spot.ts:568-575` | source-verified | Confirmed — MA-01 open |
| Fee waived by subscription, not caller-set | `info-subscriptions.ts:165-175`; `info-advice.ts:393-398,620-622` | source-verified | Confirmed — MA-02 open |
| Two freshness clocks | `info-advice.ts:69,530`; `market-advice.ts:60,419-421` | source-verified | Confirmed — MA-03 open |
| 100 bps cap on advice-led price | `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` | source-verified | Confirmed — MA-04 (economics not verifiable) |
| Standing-neutral posture | `info-advice.ts:270`; no standing write in handler | source-verified | Confirmed — MA-05 open |
| Idempotency, Night delivery, persisted signal | `info-advice.ts:402`; `finance-system.ts:146`; `market-advice.ts:368-393` | source-verified | Confirmed fixed |
| Rejection codes registered | `tool-codes.ts` codes | source-verified | Confirmed |

## Changes from prior audit

- **No regressions found** on the current tree for the five findings; all re-confirmed.
- **Previously resolved items** (idempotency, Night delivery, persisted signal, `sourceId` alias, rejection codes, negative-cash free reads) re-verified as fixed and retained under Now-fixed.
- **Runtime not re-probed**; no claim of a successful dispatcher path or profitability.

## Runtime and economics

No dispatcher probe was authorized or run. The 50,000¢ fee posts once from state; the 100 bps cap bounds any advice-led price change. A fixed-seed season A/B is required to establish economic viability, which remains **Not verifiable**.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High.
