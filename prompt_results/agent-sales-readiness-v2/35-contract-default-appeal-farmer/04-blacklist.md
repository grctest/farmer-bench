# Stage 4 - Blacklist

Status: **BROKEN**. The blacklist write is live, but it is triggered by the farm's own delivery
shortfall recorded under a "buyer default" key, not by a buyer failing to pay.

## What the docs say

- `lat.md/marketing-channels.md` - "`buyerDefaultKey` is read by deferred-pay settlement when a
  buyer-default marker is present; no current public workflow writes that marker, so buyer
  nonpayment is not yet a reachable end-to-end event." It also says a seller shortfall books the
  buyback and crop-sale lien "but do not blacklist the buyer or set a buyer-default marker".
- `lat.md/community-welfare.md#Counterparty reputation` - a blacklisted buyer is refused
  structurally, with `appeal_contract_default` as the enabling tool for a listed buyer.

## What the code does (live path)

- Writer: `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, inside
  `if (shortfallQuantity > 0)` of the **seller delivery** loop (`:1367-1377`):
  `applications: [...applications, buyerDefaultKey(contract.id)]`. This is the only writer of
  `buyer_default:` in `src/`.
- Reader: the deferred-payment branch (`:863-884`) tests
  `applications.includes(buyerDefaultKey(contract.id))` and treats true as *the buyer* defaulting.
- Blacklist writer: `marketing-contracts.ts:979-987` appends `contract.buyer` to
  `marketSalePaths.blacklistedBuyers` (and docks `counterpartyStanding` by 25) only inside that
  buyer-default branch.
- Enforcement: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (`:222-235`) is
  called at delivery (`marketing-contracts.ts:1118`), spot sale
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:203`), elevator logistics
  (`src/farmbench/tools/registry/logistics.ts:1560`), direct channels
  (`src/farmbench/tools/registry/market-channels.ts:490`), processor sale
  (`src/farmbench/tools/registry/markets.ts:1429`) and co-op delivery
  (`src/farmbench/tools/registry/community.ts:577`). `signForwardContract` also refuses a listed
  buyer with `BUYER_BLACKLISTED` (`marketing-contracts.ts:486-498`).

## Runtime evidence (seed 1)

Probe `/tmp/opencode/probe-default-appeal.ts` crafted a defaulted deferred-pay contract carrying
`buyer_default:C-PROBE1` (the marker the shortfall branch writes) and ran the real settlement:

```
cash delta 15000
blacklistedBuyers [ "probe_elevator" ]
counterpartyStanding { probe_elevator: 45 }
defaults counter 1
reputation { score: 25, defaults: 1, lastReason: "forward contract defaulted" }
```

The blacklist and both standing hits are real, but they were caused by a marker whose only
producer is a seller shortfall.

## What works

- Once written, the blacklist is enforced across every priced outlet and blocks new contracts.
- It is observable (alert `contract:blacklist:<buyer>` and `buyerTerms.blacklisted`) and
  appealable through the persisted list.

## What is broken or missing

- The event that writes the marker is the seller's failure, not the buyer's. The doc's claim that
  no workflow writes the marker is false, and its claim that seller shortfalls do not set it is
  also false.
- `src/farmbench/engine/transaction-friction.ts#forwardDefaultOutcome` publishes
  `blacklisted: true` (`:228-233`), but the live caller
  (`marketing-contracts.ts:1380-1411`) reads only `standingHit` and `netLossCents`; the blacklist
  field is discarded.
- A real buyer nonpayment never happens: the deferred-pay branch always pays at `paymentDay`
  unless the seller-shortfall marker exists.

## Fix

- Rename/split the marker: write `seller_shortfall:<contractId>` on the delivery shortfall, and
  leave `buyer_default:<contractId>` to a genuine buyer-side event.
- Introduce a real buyer-payment outcome at `paymentDay + grace` (seeded or standing-driven) that
  writes `buyer_default:` and drives the haircut/blacklist cascade.
- Consume or remove `ForwardDefaultOutcome.blacklisted`/`salesLiened`.
