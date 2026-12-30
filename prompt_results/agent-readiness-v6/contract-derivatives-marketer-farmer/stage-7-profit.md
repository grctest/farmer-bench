# Stage 7 — Profit

**Status: not verifiable from source alone; mechanics source-supported, economic outcome untested.**

Run identity: 365-day / 1,460-tick target horizon. `seed`, `rulesetId`, and opening scenario were **not exercised** — no fixed-seed dispatcher run was performed and no model provider was invoked. All claims `source-verified`.

## Technical support vs persona economics

| Question | Result | Evidence | Source |
|---|---|---|---|
| Rewards locked prices | Source-supported | Forward offer adds `FORWARD_PREMIUM_BPS=450`; HTA locks delivery-day price; basis adds bounded spread; min-price pays `max(floor, spot)`; each posts to `cash`/`receivables` via `sellSpotLot`. | `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents`, `#settleDueForwardContracts`; `#sellSpotLot` |
| Punishes shortfall | Source-supported | Shortfall buys back at `spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` via `payOrAccrue`; cash first, remainder to `accounts_payable`; contract becomes `defaulted`. | `#settleDueForwardContracts` |
| Punishes rolls/cancels | Source-supported | Roll fee from `htaRoll` band; cancel buys back at `max(contract, spot+15)` plus `htaShortfallCancellation` fee. | `#contractRollOutcome`, `#contractCancelOutcome` |
| Punishes default | Partially dead | Default haircut/blacklist path requires an unwritten marker (F-02). | `#buyerDefaultKey`, `#settleDueForwardContracts` |
| Punishes adverse hedges | Source-supported | Option settlement pays intrinsic/signed mark; short margin release; NAV marks; futures settlement entries route losses beyond margin to `accounts_payable`. | `src/farmbench/engine/options.ts#optionSettlementCashFlowCents`; `src/farmbench/engine/market-system.ts#futuresSettlementEntries` |
| Second cycle | Not tested | All ids are state-monotonic (`FWD-*`, `OPT-*`) so a second cycle is structurally possible; not probed. | `#signForwardContract`, `nextOptionPositionSequence` |
| Terminal ledger/NAV | Source-supported | `computeNav` includes cash, inventory, receivables, `margin + openPositionMarkToMarketCents`, and subtracts debt/obligations; `scoreFarmRun` reports holding and forced-liquidation bases. | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Invariants across ticks/years | Source-supported except F-01 | `assertStateInvariants` runs per tick, at Night and at dispatch; contract/option/forecast uniqueness is checked. F-01 can break a contract invariant. | `src/farmbench/engine/tick.ts`; `state/invariants*.ts` |

## Trace of the profit postings

- Contract delivery: `settleDueForwardContracts` → `sellSpotLot(..., priceIsStateDerived=true)` posts `crop_sales` credit against `cash` or `receivables`; scale shrink reduces paid quantity; drying fee debited to `storage`; standing multiplier applied to the locked price. Contract settlement is the only place the locked price becomes cash.
- Shortfall: `payOrAccrue` debits `marketing` and credits `cash` / `accounts_payable`; the penalty is not double-posted because the contract leaves `open`.
- Roll: only the carry fee hits cash; the price spread is disclosed as unrealized and realized at delivery. A second roll pays another fee.
- Cancel: `contractCancelOutcome` net is always ≤ 0 (buyback ≥ contract price and fee ≥ 0), so the path cannot monetise the forward premium; ledger posts the spread and fee separately.
- Options: premium and short margin post at open; settlement cash flow excludes the premium again (`optionSettlementCashFlowCents`), margin is released, exchange fees are once-keyed.
- NAV both bases: `computeNav` values `receivables` (par), `margin` (ledger margin + live option/futures marks), and `obligations` (including buyback payable). Forced-liquidation uses the same buckets with haircuts; no separate option liability bucket is invented.
- Invariants: the contract block reconciles `delivered + shrink + moistureRejected + shortfall = quantity`; F-01 can violate this when wet-lot quantity exceeds the contract.

## Economic result

**Not verified.** Source-derived arithmetic shows the intended incentives and real postings, but a source-only audit cannot establish that the 365-day persona path is profitable, that a fixed seed reaches terminal state without harness faults, or that a second cycle earns a positive second margin. A fixed-seed public-dispatcher probe (with operator authorisation) is required before any persona-profitability claim; none was run here.

## Open blockers for a clean full-season result

1. F-01 (Critical) — invariant violation during forward settlement with `maxMoisturePct` and oversized wet lots.
2. F-02 (High) — buyer-default / collection / appeal path unreachable.
3. F-03/F-04 (Medium) — hedge constraint not enforced; option margin calls overdraw cash.

