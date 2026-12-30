# Stage 6 — Reputation and collections

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

Trace completed sales/defaults into `recordSaleReputation` /
`recordDefaultReputation`, price/terms multipliers, scheduled collections,
appeals, and `get_reputation`; verify reputation affects live settlement rather
than only a readout.

## Evidence matrix

| Loop step | Tool / engine path | How recorded | Live settlement effect | Persisted state / invariants | Observation / readout | Exact source | Evidence |
|---|---|---|---|---|---|---|---|
| Completed forward delivery | `settleDueForwardContracts` | `recordBuyerSale(next, contract.buyer, revenueCents)` when revenue > 0 and no shortfall | next settlement uses `getBuyerStanding` → `reputationPriceMultiplier` in `effectiveBasePrice` and `reputationTermsMultiplier` in the shortfall adder | `reputation.counterparties[buyer].score/defaults`; no NAV bucket | `get_reputation`; observation `reputation` | `marketing-contracts.ts`; `buyer-standing.ts#recordBuyerSale`; `reputation.ts#reputationPriceMultiplier`, `reputationTermsMultiplier` | source-verified |
| Completed spot/direct/elevator/negotiated sale | `sell_spot`, `sell_direct`, elevator, `settle_negotiated_sale` | `recordBuyerSale` in `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `advanced-systems.ts` | `settledLotPriceCents` applies `reputationPriceMultiplier` once; direct channel uses standing/100; `getBuyerStanding` folds regulator compliance | same reputation graph; `assertMarket`/state invariants | `get_reputation` reports score/band/defaults | `buyer-standing.ts`; `market-sale-paths.ts`; `reputation.ts#recordSaleReputation` | source-verified |
| Seller shortfall | `settleDueForwardContracts` | marks `seller_shortfall:<id>`, posts buyback through `payOrAccrue`; does **not** call `recordDefaultReputation` or blacklist the buyer | shortfall adder uses `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT × (2 − termsMultiplier)` | `programsState.applications`; contract `defaulted`; `assertMarket` | `CONTRACT_DEFAULT` notice; `get_contract_settlement` | `marketing-contracts.ts` (shortfall block) | source-verified |
| Buyer default | deferred-pay branch (if marker exists) | `recordDefaultReputation(next, contract.buyer, haircutCents)`; blacklist, standing -25 | history: no public writer for `buyer_default:<id>`; `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` means no `collection` row is created | marker + `marketSalePaths`; `collection` only if recovery > 0 | `BUYER_DEFAULT` / write-off notices only if reached | `marketing-contracts.ts#buyerDefaultKey`, `settleDueForwardContracts`; M-03 | source-verified |
| Loan default | `credit.ts#recordLoanDefaultConsequences` | calls `recordDefaultReputation` on the lender key | future credit terms read reputation | reputation graph | `get_reputation` | `credit.ts#recordLoanDefaultConsequences` | source-verified |
| Scheduled collections | `settleDueCollections` | evening, reads `state.scheduled` kind `collection`; posts `cash` debit / `marketing` credit with `COLLECTION:<id>` once key | never reached in the current catalogue because the only writer requires recovery > 0 (M-03) | scheduled row removed | `COLLECTION_RECEIVED` notice | `marketing-contracts.ts#settleDueCollections` | source-verified |
| Appeal | `appeal_contract_default` (M/A/E) | requires a blacklisted buyer plus `appealEvidenceSatisfied` (buyer_default marker, safety inspection sign-off, or recorded force majeure); costs 25,000c; seeded 50/50 grant | granted appeal clears blacklist + reputation/standing + buyer default markers; denied leaves blacklist | `extendedSystems.marketSalePaths.blacklistedBuyers`; `programsState` markers | response `APPEAL_DENIED`, data | `market-channels.ts` entry; `marketing-contracts.ts#appealEvidenceSatisfied`, `restoreDefaultReputation` | source-verified |
| Readout | `get_reputation` (`*`) | `reputationReport` over persisted graph; community/neighbour branch reads standing | read-only | no asset; `reputation` is not a NAV bucket | `get_reputation`; observation `reputation` / `regulatorStandingView` | `community.ts` entry; `reputation.ts` | source-verified |

## Does reputation change live settlement?

Yes, from persisted state:

- Forward settlement: `getBuyerStanding` multiplies the contract price by the
  standing `priceMultiplier` (bounded 0.95–1.10 via reputation plus the 0.25
  regulator weight). The shortfall adder uses `2 − termsMultiplier`, so a better
  record reduces the buyback cost.
- Option quotes: `standingPriceFactor` uses persisted processor reputation.
- Futures maintenance floor: `futuresMaintenanceFloorCents` widens the floor for
  lower broker standing; a low-standing broker cannot defer a call.
- Every sale outlet resolves the same counterparty key through
  `buyer-standing.ts#buyerStandingKey` / `standingKeyForBuyer` (elevator,
  elevator-staff and `spot_elevator` unify).

## Collection / default reachability blockers

- **M-03 (Medium):** buyer default is unreachable from the public surface (no
  `buyer_default:` writer); `recordDefaultReputation` for buyer default and
  `collection` scheduled rows cannot be reached (recovery pct 0), and the buyer
  appeal cannot be exercised end-to-end. This is disclosed in `lat.md` but means
  the stage-6 collection loop is only partially demonstrated.
- **M-01 (Medium):** `get_reputation` provider schema requires a counterparty id,
  so the no-argument full-graph readout is blocked; per-id reads work.

## Gate verdict (this pass)

- Exposed: pass (read and mutation entries exist); **M-01** affects
  `get_reputation`.
- Reachable: **partial** (M-03: buyer-default collections/appeals unreachable).
- Executed: pass for completed-sale reputation; **partial** for buyer default.
- Effective: pass — reputation affects live pricing/terms.
- Observable: pass (`get_reputation`, observation, notices).
- Settled/durable: reputation graph persists and is bounded (`0..100`).
- **Stage status: source-verified; partial capability (M-01, M-03) and not
  runtime-probed.**
