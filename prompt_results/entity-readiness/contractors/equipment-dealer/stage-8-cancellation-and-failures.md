# Stage 8: Cancellation and failures

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine`, auction/relist tool, `get_advice`. |
| Exported schema | Catalog id, `used`, `financed`, `recommendationId`; rejection codes for cash/phase/duplicate. |
| Registration / availability | Registered once each. |
| Handler / dispatcher | `buy_machine` validates cash, credit availability (`NO_NEW_CREDIT`, :372) and duplicate orders before charging; auction tool checks relist fee against cash (:222-226). |
| Engine mutation | Failed paths return without mutating inventory/ledger; no machine minted without payment. |
| Scheduler / Night caller | Queued orders can lapse; no destructive rollback found. |
| Persisted state / invariants | Only successful orders persist; invariant hub validates. |
| Observation / alert | Specific codes (`INSUFFICIENT_FUNDS`, `NO_NEW_CREDIT`, duplicate-order) with enabling tools. |
| Ledger / NAV settlement | Charges only after all guards pass. |
| Exact source symbols | `machinery.ts:372,388,799`; `machinery-auction.ts:222-269`. |

## Stage-specific reality

Cancelling/lapsing an order and a failed quote have non-destructive outcomes with specific rejection codes (insufficient cash, no new credit, wrong phase, duplicate order). Auction and relist fees are applied only on success paths; a failed path cannot mint cash or deliver a machine without payment.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific non-destructive rejection codes | `machinery.ts:372,388`; `machinery-auction.ts:222` | source-verified | full |
| No cash/machine mint on failure | guards precede posting | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Failure modes are specific and non-destructive with no minting path.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
