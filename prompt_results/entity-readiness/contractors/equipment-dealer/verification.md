# Verification — Equipment dealer (re-run 3)

## Method

Source-first re-audit of the single `equipment_dealer` counterparty. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of the current `src/`, following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of the current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| Dealer profile 0.65 / 0.20 / 0¢ / 0-day / 0.25h / seller conflict | `info-network.ts#PUBLISHED_ADVICE_SOURCES:105-113` | source-verified | Confirmed |
| `get_advice` exposes dealer once with full schema | `info-advice.ts#infoAdviceToolEntries:232`, `:270`, `:795` | source-verified | Confirmed |
| `equipmentDealerQuote` exists but has no caller | `quote.ts#equipmentDealerQuote:55-117`; repo-wide search | source-verified | Confirmed — M-1 open |
| No 800 bps / 365-day product | `credit.ts#CREDIT_PRODUCT_TERM_DAYS:647`, `RATING_SPREAD_PCT:71-75`, `DEFAULT_PRIME_PCT:686` | source-verified + source-derived | Confirmed — M-2 open |
| Conflict is a hard new/used branch | `equipment-advice.ts#dealerEquipmentRecommendation:57` | source-verified | Confirmed — M-3 open |
| Advice recommendation is consumed by `buy_machine` | `info-advice.ts:487-495,542`; `machinery.ts:959-1004,1245-1249` | source-verified | Confirmed — earlier claim resolved |
| Repair/auction fees are state-derived | `machinery.ts#dealerRepairQuoteCents:875`, `#AUCTION_RELIST_COST_CENTS:1435`; `machinery-repair.ts:275`, `machinery-auction.ts:222-269` | source-verified | Confirmed |
| Lead-time queue and idempotent orders | `machinery.ts#buy_machine:799,1051-1100` | source-verified | Confirmed |
| Standing neutrality of dealer interactions | no standing write in dealer tool paths | source-verified | Confirmed (disclosed) |

## Changes from prior audit

- **H-1 (module) resolved**: `quote.ts#equipmentDealerQuote` exists; "missing module" removed from open findings; unwired-caller gap retained as M-1.
- **"Advice returns only a message" resolved**: `buy_machine` now consumes the persisted dealer recommendation; recorded under Now-fixed.
- **No regressions** found in profile, fees, lead-time queue or settlement on the current tree.
- **M-1/M-2/M-3 re-confirmed** against current source.

## Runtime and economics

No dispatcher probe was authorized or run, so no runtime success is claimed. Price/fee/interest magnitudes are state-derived from source; a fixed-seed season A/B would be required to establish dealer economics, which remains **Not verifiable**.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — M-1 (`equipmentDealerQuote` has no live caller) remains Medium.
