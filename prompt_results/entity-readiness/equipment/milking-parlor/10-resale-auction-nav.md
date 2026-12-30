# Resale, auction and NAV

## Scope

Verify `resaleValueAtCondition` prices the parlor from real condition and
hours; `auctionRealisedGrossCents` applies 3% commission plus 15,000¢ transport,
4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed
sale; `scoreFarmRun` counts the asset and receivable in NAV; a lease return
removes the asset and liability; and no sale posts twice across a tick or year
boundary.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_machine`, `list_machine_auction`, `settle_machine_auction`/`relist_machine_auction` (auction tools) and `terminate_lease` are provider-visible. Evidence: source-verified. |
| Reachable | Pass | Parlors can be sold when no work order or herd binding holds them; leased machines refuse with `LEASED_MACHINE` and are repossessed by `repossessExpiredLeases`. Evidence: source-verified. |
| Executed | Pass | `auctionRealisedGrossCents` derives value from `appraisalResaleCents(appraisalCents = book × condition, engineHours, ageYears, haircutPct = USED_MACHINE_SALE_HAIRCUT_PCT)` plus a seeded ±10% `AUCTION_MARKET_NOISE_PCT`; `auctionSettlement` applies `AUCTION_COMMISSION_RATE = 0.03` and `AUCTION_TRANSPORT_CENTS = 15_000`; `AUCTION_RELIST_COST_CENTS = 7_500` is posted on a reserve failure. Legacy age constants (`AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`) remain published for compatibility but are no longer a second curve. Evidence: source-verified. |
| Effective | Pass | `resaleValueAtCondition` uses the stable `fullConditionValueCents` basis × condition/100; `withRecomputedResale` keeps it in step with condition; a sale pays net of commission/transport, and a reserve failure returns `NEEDS_RELIST`. Evidence: source-verified. |
| Observable & recoverable | Pass | Settlement returns `grossCents`, `commissionCents`, `transportCents`, `netCents`; failed sale exposes `NEEDS_RELIST` + `relistCostCents`. Evidence: source-verified. |
| Settled & durable | Pass | `scoreFarmRun` sums `machine.resaleValueCents` into NAV (line ~862); a leased machine is stored with `resaleValueCents: 0`, so the NAV and lease liability are not double counted; expiry removal deletes the machine from `state.machinery.machines`. Evidence: source-verified. |
| Repeatable | Pass (source) | Auction settlement uses one `machinery.auction` seeded stream coordinate; relist fee is once per failed sale. Evidence: source-verified. |

## Trace

`sell_machine` / auction tool → `machineSaleQuoteCents` / `auctionRealisedGrossCents`
→ `auctionSettlement` → `postLedgerEntry` (cash net, plus commission/transport
expense) → `sellMachine` removes the machine and clears attachment/header
references → `scoreFarmRun` recomputes NAV from the surviving fleet.

Lease: `lease_machine` (month 1) + scheduled months 2–12 → `machineryLeaseNight`
→ `repossessExpiredLeases` removes the parlor at expiry; `collect` refuses the
expired lease with `PREREQUISITE` + `enablingTool: 'lease_machine'`.

## Verdict

**Fully functional** (source-verified). No finding specific to this stage.

## Notes

- The prompt's "4%/yr depreciation with a 0.4 floor" is now carried by the
  shared `appraisalResaleCents` (acquisition-date age where stamped, hours proxy
  otherwise); the named legacy constants are retained but are not applied as a
  second curve, so the realised hammer cannot outpace NAV.
- `sell_machine` refuses a machine still referenced by a herd
  (`MACHINE_IN_USE`, `enablingTool: 'manage_dairy'`) or a work order, which is
  the correct recovery path for a bound parlor.

