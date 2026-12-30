# Stage 4 — Terms effect

## Scope

Trace `reputationTermsMultiplier`; do better scores buy better contract terms?

## The helper

`src/farmbench/engine/reputation.ts#reputationTermsMultiplier` (line 109)
returns `0.9 + score/500` — 0.90 at score 0, 1.00 at 50, 1.10 at 100.
`getBuyerStanding` folds it with the regulator compliance factor into
`termsMultiplier` (`buyer-standing.ts:191`), the value every readout echoes.

## Live readers

| Reader | Site | Effect |
|---|---|---|
| Forward shortfall buyback | `marketing-contracts.ts:1474-1478` (`FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT * (2 - terms)`) | **Cash**: a better buyer pays a smaller shortfall adder |
| Processor pickup lag | `markets.ts:1901` (`Math.round(14 / terms)`) | 14 days at 50, 13 at 100 (`send_to_processing` default pickup) |
| Lender rate factor | `credit.ts:919`, used at `finance.ts:506` and `lending-night.ts:85` | Scales loan pricing on the `lender` key |
| Vet terms | `consultation.ts:637` | Consultation fee/follow-up terms |
| Co-op hint | `community.ts:1866` (`communityStandingNavHint`) | Observation hint only — no live caller besides the readout |
| Elevator settlement helper | `elevator.ts:1284, 1298` | Explicitly **advisory** in its doc comment; no live cash caller |

It does **not** touch:

- `sign_marketing_contract` pricing — `signForwardContract` uses
  `forwardOfferPriceCents(spot)` / spot and never reads `getBuyerStanding`
  (`marketing-contracts.ts:451-700`).
- `sell_spot` or `sell_direct` prices (those use `priceMultiplier`).
- Payment timing, deposits or contract quantity on signing.

## Fixed-seed evidence (`--seed 1`)

`run/probe-contracts-default.ts`, identical 1,000 bu corn forward with
`spot_elevator`, no lot delivered so the contract defaults as a seller shortfall:

| Buyer score | Status | Buyback / `settlementCents` | Cash delta |
|---|---|---|---|
| 50 | defaulted | −473,000 | −615,303 |
| 100 | defaulted | −471,000 | −613,303 |

The terms multiplier moved the penalty by 2,000c on 1,000 bu (the adder went
from 15c/bu to 13c/bu on a ~458c spot). That is the entire live "better terms"
signal on a contract.

At signing the two arms produced the same `priceCentsPerUnit` (481c), confirming
signing is reputation-blind.

## Verdict

**Mostly advisory.** `reputationTermsMultiplier` has two live effects (forward
shortfall penalty and processor pickup lag) and a lender factor that only moves
down after a default. Better reputation does not buy better contract terms in
any meaningful sense: the price, quantity, deposit and payment timing are
unchanged.

See F9 in [findings-and-fixes.md](findings-and-fixes.md).
