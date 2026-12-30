# Stage 3 — Forward contracts

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

`sign_marketing_contract`, `price_hta`, `roll_forward_contract`,
`cancel_forward_contract`, and `claim_force_majeure`; verify engine-priced terms,
delivery slots, inventory/unit requirements, fees, shortfall penalties, default
haircuts, receivables, and live `settleDueForwardContracts` callers.

## Evidence matrix

| Loop step | Tool / action | Schema & availability | Handler → engine | Night/phase caller | Persisted state / invariants | Ledger / NAV | Observation / alerts | Exact source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Sign | `sign_marketing_contract` (M/A/E) | generated; rejects caller `price`/`priceCents`; validates buyer+channel, delivery slot, type, capacity, moisture; `signalRef` only for basis | `signForwardContract`: engine quote via `forwardOfferPriceCents` (spot × 1.045); min-price floor clamped to ±`floorBandBps` (1000 bps); basis clamped to ±50c; deferred-pay payment date validated; HTA/basis/min-price stored as `pricingVariant`; fee charged at signing for min-price (≤150 bps) and basis (band) | none | contract appended to `market.contracts`; unique `FWD-<year>-<day>-<seq>`, `settle` invariants (`assertMarket`) | min-price fee `marketing` debit / `cash` credit; basis lock fee `professional_fees` debit / `cash` credit | `get_contract_terms`; `forwardOfferPriceCents`; observation `parked` / deadlines | `markets.ts` entry; `marketing-contracts.ts#signForwardContract` | source-verified |
| Price HTA | `price_hta` (M/A/E) | generated; `contractId` + optional `signalRef` | `priceHtaContract` locks the delivery reference price to engine spot (or accuracy-weighted advice), one-shot (`htaPriced` guard); charges `htaLockFeeCentsPerBu` | none | `contract.priceCentsPerUnit`, `htaPriced`; `assertMarket` compatibility | `professional_fees` debit / `cash` credit + once key `hta-lock-fee:<id>` | `get_contract_terms` shows the locked price | `marketing-contracts.ts#priceHtaContract` | source-verified |
| Delivery/settlement | engine | — | `settleDueForwardContracts` matches due `status==='open'` contracts by delivery slot and day; delivers available lots (lien/reservation/quality gates), applies moisture reject/shrink/drying, standing price multiplier, grade adjustment; shortfall buys back at `spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT × (2 − termsMultiplier)`; deferred-pay writes `receivableCents`, status `pending_payment` | live caller: `market-system.ts#createMarketSystem` (every tick); `settleDueCollections` only on evening | contract fields `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `moistureRejectedQuantity`, `shortfallQuantity`, `settlementCents`, `receipt`; `seller_shortfall:<id>` marker; `assertMarket` reconciliation | `sellSpotLot` posts cash/receivables vs crop_sales; shortfall `marketing` debit / `cash` or `accounts_payable` (`payOrAccrue`); deferred pay collects on payment day to `cash`/`receivables` | `get_contract_settlement`, receipt lines, `CONTRACT_DEFAULT` / `FORCE_MAJEURE` notices | `marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Roll | `roll_forward_contract` (`*`) | **H-01**: required args point to `positionId`; handler reads `contractId`; exported schema omits `deliveryDay` | `contractRollOutcome`: 4c/bu band midpoint (override only inside 3–5c); re-prices non-locked HTA at spot; preserves locked HTA/min-price/basis price; changes delivery day/year; fees charged from cash | none | contract delivery mutated; performance/invariant unchanged | roll fee `marketing` debit / `cash` credit | `get_contract_terms`, unrealized spread in data | `advanced-systems.ts` roll tool; `marketing-contracts.ts#contractRollOutcome` | source-verified |
| Cancel | `cancel_forward_contract` (`*`) | generated; `cancelFeeCents` optional | `contractCancelOutcome`: buyback floor `max(contract price, spot + 15c)`; published fee 10–15c/bu band (out-of-band override flagged); posts spread and fee separately; writes `cancelled` status and notice; `INSUFFICIENT_FUNDS` if net cost > cash | none | contract becomes excused `cancelled` with all settlement fields zero (invariant closed form); `CONTRACT_CANCELLED` notice | spread cash/marketing entry + fee `marketing` debit / `cash` credit | `get_contract_terms`; `CONTRACT_CANCELLED` notice | `advanced-systems.ts` cancel tool; `marketing-contracts.ts#contractCancelOutcome` | source-verified |
| Force majeure | `claim_force_majeure` (`*`) | generated; `filed`/`inspectorSignoff`/`weatherRecord` booleans echoed, never trusted | `forceMajeureClaimStatus` needs recorded `state.forceMajeure.filed` AND (`zeroTicks >= windowTicks` or inspector notice/app key); writes `relieved` closed form; due-date reconciliation charges `htaShortfallCancellationFeeCentsPerBu()` | due reconciliation inside `settleDueForwardContracts` (live) | **C-01**: relieved contract is rewritten to `settled` with `deliveredQuantity 0` → `assertMarket` throws on the next validating tick | reconciliation `marketing` debit / `cash` credit (once key `FORCE-MAJEURE-RECON:<id>`) | `FORCE_MAJEURE_RELIEF` notice; `get_contract_terms` shows `ACT_OF_GOD` | `marketing-contracts.ts#fileForceMajeureRecord`, `forceMajeureClaimStatus`, `settleDueForwardContracts` | source-verified |
| Buyer default / collections | engine | — | `settleDueForwardContracts` haircuts a deferred-pay receivable only if `buyer_default:<id>` is present; no public writer exists (M-03); `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`, so `collection` rows are never created | `settleDueCollections` (evening, inside the same function) | M-03 unreachable marker; default sets blacklist + standing -25 + `recordDefaultReputation` if reached | haircut `marketing` debit / `cash` debit / `receivables` credit | `BUYER_DEFAULT` / collection notices only if reached | `marketing-contracts.ts#buyerDefaultKey`, `settleDueCollections` | source-verified |

## Notes on the prompt's "engine-priced" requirement

- `sign_marketing_contract` rejects caller `price`/`priceCents`; the base price is
  always `marketPrice(market, crop)` and the forward premium is clamped by
  `FORWARD_PREMIUM_BPS` (450) and `FORWARD_TERM_BANDS`.
- Shortfall buybacks, cancel buybacks, roll fees, and HTA lock fees all come from
  published constants/banks; caller overrides outside a bank are ignored and
  flagged by `ignoredFeeOverride` (F21-01/F21-02).
- **C-01** is a real defect in the relieved-contract settlement path and should
  block a claim of a clean force-majeure loop.

## Gate verdict (this pass)

- Exposed: pass for sign/price/cancel/claim; **partial for roll (H-01)**.
- Reachable: pass (channels, slots, cash gates are explicit).
- Executed: handler/Night wiring is live; `settleDueForwardContracts` is called
  from `createMarketSystem` every tick; **relied contract path breaks the
  invariant (C-01)**.
- Effective: engine pricing, unit and moisture gates, and standing multipliers
  are applied.
- Observable: pass; `get_contract_terms`/`get_contract_settlement` expose terms,
  fee bands and settlement lines; `CONTRACT_DEFAULT` / `FORCE_MAJEURE_RELIEF`
  notices exist.
- Settled/durable: deferred receivables persist; **C-01** prevents a durable
  relieved contract.
- **Stage status: partially functional (source-verified).**
