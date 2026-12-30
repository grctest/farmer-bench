# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Probe setup

- Seed `1`, canonical opening.
- A deferred-pay forward contract is signed through the public dispatcher (`sign_marketing_contract`) and 100 bu of corn are placed in inventory so the delivery is not gated by a missing lot.
- Settlement runs through `settleDueForwardContracts` (the exact function the markets tick calls at `src/farmbench/engine/market-system.ts:569`).
- Part 1 walks the **live** flow: delivery day 10 morning, payment day 20 evening, then a 365-day (morning/afternoon/evening) settlement walk.
- Part 2 injects `buyerDefaultKey(contractId)` into `programsState.applications` (no live writer exists) to exercise the haircut, blacklist and appeal branches.

## Live 365-day result

| Metric | Value |
|---|---|
| Contract | `FWD-0-1-0001` (deferred_pay, 100 bu corn, 460c/bu) |
| Delivery (day 10) | `receivableCents: 46000`, status `pending_payment` |
| Payment (day 20) | `cashDelta: 46000`, status `settled` |
| `defaults` max over the year | **0** |
| `buyer_default:` markers ever | **0** |
| Blacklist entries ever | **0** |
| Final `marketSalePaths` | `null` (never created) |

So in a full year the deferred-pay buyer simply pays in full; nothing about the default/appeal mechanic is reached, and no value moves for it (probe `B4`, `C1`).

## Injected-default result (what the mechanic does when reached)

| Effect | Observed |
|---|---|
| Cash | 46,000c receivable → 23,000c cash; 23,000c haircut debited to `marketing` |
| Notices | `BUYER_DEFAULT`, `BUYER_DEFAULT_WRITE_OFF` |
| Blacklist | `["spot_elevator"]`; `defaults: 1` |
| Delivery standing | 70 → 45 |
| Reputation record | 50 → 25 (written under the `spot_elevator` alias key) |
| `getBuyerStanding` score | 51 → 48 (the reputation half is read from a different key) |
| Collection row | none (recovery 0) |
| Appeal (granted) | blacklist + marker cleared, standing 45 → 55, reputation 25 → 55, cash −25,000c |
| Appeal (denied) | blacklist + marker retained, standing 45 → 40, cash −25,000c |

## Is the mechanic cosmetic?

- **The settlement arithmetic is real, not cosmetic.** When a marker exists, the ledger moves: cash is reduced, the receivable is closed, a write-off notice is filed, the buyer is blacklisted, standing and reputation are lowered. `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` literally drives the posted amount (46,000 → 23,000).
- **The mechanic is unreachable, however.** No live process produces the `buyer_default:` marker, and therefore no real season ever reaches any of the above. The docs already say as much (`lat.md/marketing-channels.md`).
- **The appeal restores standing/reputation but never cash.** That matches the published `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`; a "cleared" appeal cannot make the farm whole on cash, only on buyer standing.

## Overall verdict

**Blocked for this lens.** Three things have to land for the default-and-appeal loop to be usable by an agency:

1. A live, engine-derived buyer non-payment event that writes `buyerDefaultKey(contractId)` (currently zero writers; F-01).
2. A structured refusal for a blacklisted buyer instead of the unregistered `HARNESS_ERROR` (F-02).
3. A discovery path for the default state: the observation `contracts` slice is budget-pruned (F-03), and the appeal outcome is a seeded coin flip rather than an evidence decision (F-04).

Everything downstream (haircut ledger posting, blacklist, standing, appeal clearing) is real and observable once state exists; the gap is that the state never originates and the entry points break or hide it.

## Status

- Evidence class: `runtime-probed` (seed 1, 365-day settlement walk) + `source-verified`.
- Outcome: **blocked** — real conditional mechanic, unreachable in live play.
