# Stage 5 — Default recording

## Scope

Call `recordDefaultReputation`; does a default mutate standing durably?

## What the helper does

`src/farmbench/engine/reputation.ts#recordDefaultReputation` (line 262):

```ts
const hit = lostCents > 100_000 ? 30 : 25;
return adjustReputation(state, counterpartyId, -hit, 'forward contract defaulted');
```

It is a pure state write through `adjustReputation`: score moves by −25 or −30,
`defaults` increments (because the reason contains `default`), `lastReason` is
set, and the record is persisted under `state.reputation.counterparties[key]`.
It does **not** write `marketSalePaths.blacklistedBuyers` and does **not**
consult `buyerStandingBlock`.

## Live callers

`rg recordDefaultReputation src/farmbench`:

| Call site | Counterparty | Publicly reachable? |
|---|---|---|
| `src/farmbench/engine/credit.ts:689` (`recordLoanDefaultConsequences`) | `lender` | Yes (loan default) |
| `src/farmbench/engine/marketing-contracts.ts:1179` | contract buyer | **No** — inside the buyer-default branch |

The buyer call site is guarded by a persisted marker:

```ts
// marketing-contracts.ts:1016-1022
const buyerDefaults = (next.programsState?.applications ?? []).includes(
  buyerDefaultKey(contract.id),
);
...
if (buyerDefaults) { ... next = recordDefaultReputation(next, contract.buyer, haircutCents); }
```

`rg "buyer_default:" src/farmbench` finds only readers
(`marketing-contracts.ts:345, 1020`, `observe-views.ts:2809`) and the
`appeal_contract_default` clearer (`marketing-contracts.ts#clearBuyerDefaultMarkers`).
**No writer exists**, which matches the published docs: "no current public
workflow writes that marker, so buyer nonpayment is not yet a reachable
end-to-end event" (`lat.md/marketing-channels.md`, section on forward offers).

There is also no tool named for default recording; `get_market_standing`,
`get_reputation`, `get_contract_terms` and `get_contract_settlement` are all
read-only.

## Fixed-seed evidence (`--seed 1`)

`run/probe-reputation-loop.ts` calls `recordDefaultReputation` directly on
`state` (an engine-level state injection, not a public tool):

```json
DEFAULTS_AND_BLACKLIST {"scoreSteps":[25,0],
  "standing":{"score":0,"band":"blacklisted",...},
  "buyerStandingBlock":{"code":"BUYER_SUSPENDED","enablingTool":"get_market_standing"},
  "blacklistedBuyersPersisted":null,
  "sellSpotCode":"BUYER_SUSPENDED"}
ONE_DEFAULT {"scoreAfterOne":25,"band":"watch","blacklisted":false,
  "buyerStandingBlock":null,"sellSpotCode":"OK"}
```

- One default: 50 → 25 (`watch`), **not blocked**, `sell_spot` sells.
- Two defaults: 50 → 25 → 0 (`blacklisted`), `buyerStandingBlock` returns
  `BUYER_SUSPENDED`, `sell_spot` is refused.
- `marketSalePaths.blacklistedBuyers` is still `null` — the default helper never
  adds the buyer to the persisted list.

During the 365-day season and the deferred-pay probe, `marketSalePaths.defaults`
stayed `0` and `blacklistedBuyers` stayed `[]`; `appeal_contract_default`
answered `VALIDATION_ERROR / buyer is not blacklisted`.

## Verdict

**Durable mutation: yes. Reachable through play: no.** `recordDefaultReputation`
works when called, but no public workflow triggers it for a buyer, and it
blacklists by score band only (two defaults), never via the persisted list.

See F3 and F4 in [findings-and-fixes.md](findings-and-fixes.md).
