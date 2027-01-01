# The buyer-reputation farmer — sales-readiness audit

Audit of `prompts/sales-prompts/27-buyer-reputation-farmer.md` against the
current tree, re-derived 2026-12-29 with source verification and fixed-seed
(`--seed 1`) dispatcher probes.

## Current verdict (2026-12-30, after implementation)

**Live and enforced end-to-end.** Every defect the audit found is implemented
and verified by regression tests and fixed-seed probes:

- `sell_spot` pays the full reputation premium above the lot's harvested book
  value (score 75 → 471c, 100 → 483c; neutral 460c unchanged), and the published
  `counterpartySalePriceCents` helper is the live quote authority.
- `sales.buyerStanding` and `sales.contracts` are published in the observation
  within `SALES_SLICE_CHAR_BUDGET`; `get_reputation {}` returns the whole graph;
  `get_market_standing` includes per-buyer scores and multipliers.
- A buyer default is reachable through public play (delivery-miss standing
  collapse on a deferred-pay due date), haircuts the receivable, blacklists the
  buyer, and `sell_spot` refuses the buyer with `BUYER_SUSPENDED`.
- Blacklisted and band-blacklisted buyers are refused at signing with the
  registered `BUYER_BLACKLISTED` code (never `HARNESS_ERROR`).
- Better reputation buys better signing terms (forward premium, signing fees,
  shortfall adder), and a wet-lot forward delivery settles without breaking the
  contract invariant.
- Caller-supplied prices still return `INVALID_SALE / CALLER_PRICING_IGNORED`.

See `findings-and-fixes.md#implementation-status-2026-12-30` and
`verification.md#implementation-verification-2026-12-30`.

## Original audit verdict (2026-12-29, pre-implementation)

**Partially live, and the default/blacklist half is unreachable through public
play.** Buyer reputation is a real persisted graph that moves on paid sales and
really reprices forward deliveries, but several stages are one-sided, pruned
from the observation, or unreachable:

- **What works.**
  - `state.reputation.counterparties` is durable state, readable from
    `get_standing`, `get_reputation <id>` and the top-level `reputation` array of
    `get_observation`; `get_market_standing` exposes the persisted blacklist and
    delivery standing.
  - A paid sale moves the buyer's reputation (`sell_spot` on corn: 50 → 52) via
    `recordBuyerSale` → `recordSaleReputation`.
  - Reputation reprices a **forward delivery** in cash: the same 1,000 bu corn
    forward settled at 423,000c at score 50 and 444,000c at score 100 (+21,000c,
    the full +5% `reputationPriceMultiplier`).
  - The **negative** side of the spot curve is live: a `watch` elevator (score
    25) paid 449c/bu and 2,209,301c cash against 460c / 2,263,794c at neutral.
  - `reputationTermsMultiplier` reaches the forward shortfall penalty (buyback
    473,000c at score 50 vs 471,000c at score 100) and the processor pickup lag
    (`round(14 / terms)` days).
  - `buyerStandingBlock` is wired into every priced sale outlet (`sell_spot`,
    `sell_direct`, `deliver_to_coop`, `send_to_processing`, `sell_product`) and
    returns `BUYER_SUSPENDED` with a cause-appropriate `enablingTool`.
  - Caller-supplied sale prices are rejected (`CALLER_PRICING_IGNORED`).
- **Broken / missing.**
  1. **HIGH — the `sell_spot` reputation premium is clamped away by the lot
     book-value cap.** At score 75/100 the quote rose to 471/483c but
     `effectivePriceCentsPerUnit` stayed 460c and cash was identical to neutral
     (2,263,794c). `settledLotPriceCents` takes
     `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` and the lot
     book value equals the base catalog price, so the standing multiplier is
     never paid on the upside. ([03-price-effect.md](03-price-effect.md), F1)
  2. **HIGH — `counterpartySalePriceCents` has no live caller in `src/`.** The
     exported helper the prompt names is imported only by a unit test; every
     live sale path goes through `getBuyerStanding` / `settledLotPriceCents`
     instead. ([03-price-effect.md](03-price-effect.md), F2)
  3. **HIGH — a buyer default is unreachable, so blacklisting never fires.** The
     only buyer call site of `recordDefaultReputation` sits behind a
     `buyer_default:<contractId>` marker that no `src/` code writes (the docs
     admit this). A 365-day seed-1 season and a delivered deferred-pay contract
     both end with `marketSalePaths.defaults = 0` and
     `blacklistedBuyers = []`; `appeal_contract_default` answers "buyer is not
     blacklisted". ([05-default-recording.md](05-default-recording.md),
     [07-blacklist.md](07-blacklist.md), F3)
  4. **HIGH — `buyerStandingBlock` is never reached through legal play.**
     Delivery-standing collapse alone (`counterpartyStanding = 0`, reputation
     50) blends to 25 (`watch`, not blacklisted); the only score mover in play
     is `+1/+2` per sale. Injecting two engine defaults (50 → 25 → 0) does block
     `sell_spot` with `BUYER_SUSPENDED`, so the gate works once state reaches it.
     ([07-blacklist.md](07-blacklist.md), F4)
  5. **HIGH — a wet-lot forward delivery violates the contract invariant.**
     Delivering a 16.5%-moisture lot wrote `deliveredQuantity 1000`,
     `grossDeliveredQuantity 1021`, `scaleShrinkQuantity 21` and the next tick
     threw `TypeError: forward contract FWD-0-1-0001 is invalid`. Scale-shrunk
     deliveries cannot settle. ([06-contract-settlement.md](06-contract-settlement.md), F5)
  6. **MEDIUM — `buildObservation` prunes `sales.buyerStanding` and
     `sales.contracts`.** The 900-char sales budget drops both before the floor
     slices; the observation shows `assetSales, elevator, gradeDiscountLadder,
     saleableLots` only (5,033 chars, well over budget because
     `gradeDiscountLadder` is not in the prune order). The agent sees scores in
     the top-level `reputation` array but no multipliers, blacklist status or
     contract terms. ([01-orientation.md](01-orientation.md), F6)
  7. **MEDIUM — `get_reputation` with no id is rejected by the dispatcher
     schema.** `tools/registry.ts` requires `counterpartyId|counterparty_id|id`,
     so the whole-graph branch in the handler is dead:
     `get_reputation {}` → `VALIDATION_ERROR`. `get_standing` still returns the
     full graph. ([01-orientation.md](01-orientation.md), [02-reputation-state.md](02-reputation-state.md), F7)
  8. **MEDIUM — a persisted-blacklisted buyer's `sign_marketing_contract`
     refusal is an unregistered code.** `BUYER_BLACKLISTED` is not in
     `tool-codes.ts`, so the dispatcher rewrites it to `HARNESS_ERROR`.
     `sign_marketing_contract` also checks only the list, not the band, while
     settlement checks both. ([06-contract-settlement.md](06-contract-settlement.md), F8)
  9. **MEDIUM — contract signing terms are reputation-blind.** Forward/deferred
     offers use `forwardOfferPriceCents(spot)` and ignore the buyer's score; the
     only term that moves is the shortfall adder (~1,500–2,000c per 1,000 bu)
     and the processor lag. Better scores do not buy better contract terms.
     ([04-terms-effect.md](04-terms-effect.md), F9)
  10. **LOW — `get_market_standing` omits reputation scores and multipliers.**
      The agent has to join three readouts (`get_reputation`, `get_standing`,
      `get_market_standing`) to know a buyer's price multiplier. ([02-reputation-state.md](02-reputation-state.md), F10)

## Evidence summary

| Check | Result |
|---|---|
| Reputation graph persisted and readable | Yes (`state.reputation.counterparties`) |
| `get_reputation()` whole-graph branch reachable | **No** — schema requires an id |
| Top-level observation `reputation` exposes scores/bands | Yes |
| `sales.buyerStanding` / `contracts` in observation | **No** — pruned by 900-char budget |
| Sale moves buyer score (seed 1 corn spot) | Yes (50 → 52) |
| `sell_spot` price effect — downside (score 25) | Yes (449c vs 460c, −54,493c cash) |
| `sell_spot` price effect — upside (score 75/100) | **No** — clamped to 460c by book value |
| Forward delivery price effect (score 50 vs 100) | Yes (423,000c vs 444,000c) |
| `counterpartySalePriceCents` live caller | **No** (test-only) |
| Terms effect on forward shortfall (score 50 vs 100) | Yes (473,000c vs 471,000c) |
| Terms effect on contract signing | **No** |
| Buyer default reachable via public tools | **No** (`buyer_default:` has no writer) |
| `recordDefaultReputation` moves score / band | Yes (50 → 25 → 0; band `blacklisted`) |
| `buyerStandingBlock` blocks `sell_spot` at score 0 | Yes (`BUYER_SUSPENDED`) |
| Blacklist reachable without synthetic score injection | **No** |
| Blacklisted `sign_marketing_contract` refusal | **HARNESS_ERROR** (`BUYER_BLACKLISTED` unregistered) |
| Wet-lot forward delivery | **Crashes next tick** (invariant) |
| Deferred-pay contract collect | Yes (receivable 405,000c → paid, no default) |
| Caller price rejected | Yes (`CALLER_PRICING_IGNORED`) |
| Fixed-seed 365-day season | Crop matures (gdd 1425) but the harvest WO never yields a lot by day 365; no sale, reputation stays 50, defaults 0, blacklist empty; `buyerStanding` never in observation ([08](08-settlement-and-evidence.md)) |

## Report contents

- [01-orientation.md](01-orientation.md) — what `buildObservation` shows before a sale
- [02-reputation-state.md](02-reputation-state.md) — the `COUNTERPARTY` graph and score mutation
- [03-price-effect.md](03-price-effect.md) — `reputationPriceMultiplier` and `counterpartySalePriceCents`
- [04-terms-effect.md](04-terms-effect.md) — `reputationTermsMultiplier` in contracts and terms
- [05-default-recording.md](05-default-recording.md) — `recordDefaultReputation` and its reachability
- [06-contract-settlement.md](06-contract-settlement.md) — `settleDueForwardContracts` and defaults
- [07-blacklist.md](07-blacklist.md) — `buyerStandingBlock` and the sale dispatcher
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — the 365-day fixed-seed season
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchors, probes and commands

Probe scripts and raw output: [`run/probe-reputation-loop.ts`](run/probe-reputation-loop.ts),
[`run/probe-contracts-default.ts`](run/probe-contracts-default.ts),
[`run/probe-season.ts`](run/probe-season.ts), and their `.output.txt` companions.

## Method and evidence classes

- `source-verified`: every file/symbol cited was read in the current tree and its
  live caller chain traced.
- `runtime-probed`: seed-1 fixed-seed dispatcher probes (`invokeTool`) on
  unchanged engine code. Documented preconditions (synthetic lot injection,
  clock placement) are recorded in the probe headers.
