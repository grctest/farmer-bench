# Stage 6: Pricing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified + source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine`, repair/auction tools, `quote.ts#equipmentDealerQuote`. |
| Exported schema | Caller `rateBps`/`termDays` ignored; financing terms from `creditRateBps`/`CREDIT_PRODUCT_TERM_DAYS`. |
| Registration / availability | Quote authority exists but has no caller (M-1). |
| Handler / dispatcher | `dealerRepairQuoteCents:875`, `AUCTION_RELIST_COST_CENTS:1435`=7,500¢ live in repair/auction tools; financing at `:394-395,1091-1100`. |
| Engine mutation | `credit.ts#RATING_SPREAD_PCT:71-75` (A 2.5/B 4.0/C 6.0), `DEFAULT_PRIME_PCT:686`=8.0, `dealer_financing` term 1,095 days (:647). |
| Scheduler / Night caller | Interest posts through finance Night; relist fee posts in auction tool. |
| Persisted state / invariants | Purchase, loan and fee ledger entries; invariant hub validates. |
| Observation / alert | `annualInterestBps`, `rateBps`, `termDays` disclosed in `buy_machine` data (:1091-1100). |
| Ledger / NAV settlement | Quote/purchase/fees/loan post once via `postLedgerEntry`. |
| Exact source symbols | `quote.ts#equipmentDealerQuote:55`; `credit.ts#CREDIT_PRODUCT_TERM_DAYS:647`; `machinery.ts:394-395`. |

## Stage-specific reality

Repair quote and 7,500¢ auction/relist fee are state-derived and live. The advertised 800 bps / 365-day equipment loan does not exist: `dealer_financing` is 1,095 days at prime+rating spread (1,050/1,200/1,400 bps) — **source-derived** arithmetic over **source-verified** constants (M-2). The seller conflict does not let the dealer override price, and standing cannot mint a discount. The single quote authority is unwired (M-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No 800 bps/365-day loan | `credit.ts:647,71-75,686` | source-verified + source-derived | partial — M-2 |
| Quote authority unwired | `quote.ts:55-117`; no caller | source-verified | partial — M-1 |
| Fees state-derived, caller-proof | `machinery.ts:875,1435`; `machinery-auction.ts:222-269` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **M-1 (Medium)** — `equipmentDealerQuote` unwired.
- **M-2 (Medium)** — Advertised 800 bps / 365-day loan absent.

## Stage verdict

Fees and financing are state-derived, but the loan terms contradict the advertised product and the quote authority has no consumer.

Legend: **source-verified** = direct read; **source-derived** = arithmetic over source; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
