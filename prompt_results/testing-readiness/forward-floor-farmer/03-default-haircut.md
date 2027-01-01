# Default haircut

## Scope

`BUYER_DEFAULT_HAIRCUT_PCT` must permanently mark the buyer and reprice future terms.

## Relevant docs

- `lat.md/marketing-channels.md#Forward contracts and collections` — "`BUYER_DEFAULT_HAIRCUT_PCT` pricing a permanent default loss at the published `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` recovery rate"; "`buyerDefaultKey` is read by deferred-pay settlement when a buyer-default marker is present; no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event."
- `lat.md/finance.md#Credit and debt` — receivable and default consequences.
- `lat.md/events-markets.md#Contracts and futures` — delivery/default context.

## Source anchors

- `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` (line 147, value `0.5`).
- `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (line 150).
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (line 973): due-payment branch lines 1002-1028 reads the marker and computes `haircutCents`; default side effects lines 1075-1180 (blacklist, standing `-25`, `recordDefaultReputation`).
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (line 144) — repriced `priceMultiplier` / `termsMultiplier`.

## Observed behaviour (seed 1)

### Probe setup

- Signed a `deferred_pay` contract: corn, `spot_elevator`, `10 bu`, delivery day `5` morning, payment day `12`.
- Injected a traceable corn lot, delivered at day-5 morning → contract `pending_payment`, `receivableCents: 4600` (`10 × 460`).
- Before any default, the run's `programsState.applications` contained **no** `buyer_default:` marker: no public tool had written one.
- The marker `buyer_default:FWD-0-1-0001` was then seeded into the probe state (harness-only, mirroring the unit tests), and the evening of payment day 12 was completed through `end_phase`.

### Result with the marker

Ledger posting `onceKey: DEFERRED-PAY:FWD-0-1-0001`:

| Account | Direction | Amount |
|---|---|---|
| `cash` | debit | `2300` |
| `marketing` | debit | `2300` |
| `receivables` | credit | `4600` |

- `haircutCents = round(4600 × 0.5) = 2300`; `paidCents = 2300` — matches `BUYER_DEFAULT_HAIRCUT_PCT`.
- Notices: `BUYER_DEFAULT` ("Buyer spot_elevator defaulted on FWD-0-1-0001; receivable haircut 2300c") and `BUYER_DEFAULT_WRITE_OFF` ("2300c ... permanently written off").
- `marketSalePaths.defaults` incremented to `1`; `blacklistedBuyers: ['spot_elevator']`; `counterpartyStanding.spot_elevator: 45` (from `70`, `-25`).
- `getBuyerStanding('spot_elevator')`: score `51 → 48`, `priceMultiplier: 1.001 → 0.998`, `termsMultiplier: 1.002 → 0.996`, `blacklisted: false → true`, `blacklistCause: 'list'`.
- Contract status `settled`; `receivableCents` reset to `0`.
- `assertLedgerBalanced` clean; `assertStateInvariants` clean.

### Control without the marker

Same steps without seeding the marker:
- Posting `DEFERRED-PAY:FWD-0-1-0001`: `cash` debit `4600`, `receivables` credit `4600`.
- Contract `settled`; blacklist empty; no `buyer_default` marker; standing unchanged.

### Reachability finding

No public tool, work order, or simulation system writes `buyer_default:<contractId>`. `settleDueForwardContracts` only **reads** it. A farmer who signs a forward and walks away from delivery instead books `seller_shortfall:<id>` (see [05-standing-persistence.md](05-standing-persistence.md)), so the 50% buyer-default haircut is not reachable end-to-end. The doc itself states this gap.

## Rejection codes

- The marker path has no rejection: settlement succeeds with `OK`.
- A subsequent `sign_marketing_contract` for the blacklisted buyer returns `HARNESS_ERROR` (the handler emits unregistered `BUYER_BLACKLISTED`) — detailed in [05-standing-persistence.md](05-standing-persistence.md).

## Score effects

- With the marker: cash and net assets fall by the `2300` c haircut (receivable `4600` exchanged for `2300` cash; the other `2300` is a `marketing` expense).
- Without the marker: no loss; full `4600` c received.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL (unreachable)** — the haircut mechanism computes and posts correctly under a seeded marker, but no public workflow writes the marker, so the prompt's default-haircut check cannot be exercised through agent actions.


## Implementation update (2026-12-31)

**PASS** — `settleDueForwardContracts` now derives buyer solvency from persisted buyer standing (`buyerSolvencyFailed`, threshold `BUYER_DEFAULT_SOLVENCY_STANDING` 40) and stamps `buyer_default:<id>` once on the due-payment loop before computing the `BUYER_DEFAULT_HAIRCUT_PCT` haircut. A missed delivery window drops a buyer's delivery standing through public market-system ticks, so the default, 50% haircut, blacklist and standing/reputation hit are reachable end-to-end without state injection. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and `/tmp/fff-probe/probe-default-public.ts`.
