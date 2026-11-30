# Stage 10: Settlement, ledger and NAV

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine`, repair/auction tools, financing. |
| Exported schema | No caller-set amounts; price/interest/fee from state. |
| Registration / availability | Registered once each. |
| Handler / dispatcher | Purchase posts price + options; financing posts loan principal and interest; auction posts 7,500¢ relist fee (`machinery-auction.ts:237-253`). |
| Engine mutation | Balanced ledger entries and machine inventory; cash from `accountBalanceCents`. |
| Scheduler / Night caller | Finance Night settles interest; no second recharge path found. |
| Persisted state / invariants | Purchase/loan/fee entries and asset persist across tick/year. |
| Observation / alert | Price/fee/rate disclosed in tool data. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`/`#scoreFarmRun` count the asset and loan liability. |
| Exact source symbols | `machinery.ts:1091-1100`; `machinery-auction.ts:222-269`; `ledger.ts#postLedgerEntry`. |

## Stage-specific reality

Quotes, purchases, fees and loan disbursements post once through balanced `postLedgerEntry` entries; cash and NAV reflect them at the same tick. `scoreFarmRun`/`computeNav` count the acquired machine asset and the loan liability. Persistence across `runTick` and the year boundary is present; no second path recharges the same order in source.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Single balanced postings | `machinery.ts:1091-1100`; `machinery-auction.ts:237-253` | source-verified | full |
| Asset and liability scored | `scoring.ts#computeNav#scoreFarmRun` | source-verified | full |
| No double recharge | dedupe guards in `buy_machine` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage (M-1/M-2 concern pricing authority/terms, not posting mechanics).

## Stage verdict

Settlement is single-post, balanced and durable with asset/liability scoring.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
