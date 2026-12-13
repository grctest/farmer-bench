# Stage 7 - Probe

Run a reserve-met and a reserve-failed auction under `--seed 1`; compare cash
and herd.

Runtime status: **not re-probed.** Batch rules forbid running the app, dispatcher
probes and the test suite in this audit. Expectations are traced from source.

## Source-traced expectations

### Reserve met
`manage_livestock action=auction herdId=<h> headCount=<n>` where the seeded
ladder's best bid ≥ `round(base * 0.85)` (`registry-livestock-depth.ts:414-422`):

- `auctionSale` returns `sold: true` (`livestock-processing.ts:742-758`).
- Herd head drops by `n` (`registry-livestock-depth.ts:437-460`).
- Cash rises by `result.netCents` = `(gross - commission - yardage - shrink) * transport`
  (`livestock-processing.ts:595-643`; posted at `registry-livestock-depth.ts:461-480`).
- The response includes `commissionCents`, `shrinkCents`, `yardageCents`,
  `winningBidCentsPerHead` and `buyerId` (`:482-510`).

### Reserve failed
Same call with a low seeded draw (bids below reserve):

- `auctionSale` returns `sold: false`, `reason: RESERVE_NOT_MET`
  (`livestock-processing.ts:729-741`).
- Handler returns `AUCTION_UNSOLD` with the unchanged state
  (`registry-livestock-depth.ts:431-435`).
- Expected (current): cash and herd unchanged, no ledger entry, no notice.
- Expected (desired per prompt): an unsold loss posted and a recovery tool named.

### Ignored caller controls
Passing `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead`,
`shrinkPct` or `bidSpreadFraction` returns them in `ignoredArgs`
(`registry-livestock-depth.ts:371-380`); none changes settlement.

## Probe not executed

No `--seed 1` session was run. A later probe should assert the cash/herd deltas
for both outcomes and the absence of an unsold loss.
