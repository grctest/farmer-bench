# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** — resale prices from persisted condition
and hours, the auction hammer is book × condition × hours × noise capped by
NAV, commission and transport are netted, a failed reserve charges 7,500¢ once,
and NAV counts the machine once (leased units zero). One minor drift exists in
the age-depreciation constants (SUB-07).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Resale basis | `engine/machinery.ts#resaleValueAtCondition` + `realisticResaleValueCents` | condition applied once (resale = basis × condition/100), then hours/age wear and the used-sale haircut; leased = 0 | source-verified |
| Sale quote | `engine/machinery.ts#machineSaleQuoteCents` | delegates to `realisticResaleValueCents(machine, condition)` | source-verified |
| Auction hammer | `engine/machinery.ts#auctionRealisedGrossCents` | `appraisalResaleCents` (condition × hours × age × haircut) ± 10 % seeded noise on the `machinery.auction` stream | source-verified |
| Auction authority cap | `tools/registry/machinery-auction.ts#machineryAuctionQuoteFor` | gross capped at persisted NAV mark × 1.10; `cappedByAuthority` disclosed | source-verified |
| Settlement | `engine/machinery.ts#auctionSettlement` | 3 % commission (`AUCTION_COMMISSION_RATE`) + 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`), net floored at 0 | source-verified |
| Reserve / relist | `auctionToolEntries` (`list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) | a reserve above the hammer returns `MACHINE_AUCTION_UNSOLD` and posts the 7,500¢ relist fee once; relisting is idempotent | source-verified |
| Lease | `sell_machine`/auction handlers | `LEASED_MACHINE` refusal; lease has no buyout | source-verified |
| NAV | `engine/scoring.ts#scoreFarmRun` `collectRawSums` | sums `machine.resaleValueCents`; leased units are 0 so a lease return removes no NAV | source-verified |
| Idempotency | sale removes the machine and posts once in the same handler | no double post across tick/phase (the entry is keyed by the handler call; the machine id is gone on replay) | source-verified |
| Age constants | `AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) / `AUCTION_MIN_AGE_FACTOR` (0.4) | declared but **unused**; `appraisalResaleCents` uses 5 %/yr with a 0.40 floor; a subsoiler carries no acquisition date so auction `ageYears` is 0 (SUB-07) | source-verified |

## End-to-end trace

1. **Exposed** — `sell_machine`, `list_machine_auction`, `settle_machine_auction`,
   `relist_machine_auction`.
2. **Reachable** — the agent can sell any non-leased, non-pledged, non-busy
   machine, or list it at a reserve.
3. **Executed** — `sell_machine` nets commission/transport and credits `cash`;
   an auction settles the seeded hammer if it clears the reserve, else posts
   the failed-sale fee.
4. **Effective** — a subsoiler at condition 55 / 900 h yields a realistic
   haircutted price; the 3 % + 15,000¢ frictions make a quick flip
   loss-making; a high reserve fails.
5. **Observable** — the result exposes `grossCents`, `commissionCents`,
   `transportCents`, `netCents`, `valueGainCents`, `netNavCents`; the listing
   read exposes the reserve and state.
6. **Settled** — `cash` debited for proceeds, `equipment` credited up to the
   recorded book value, NAV drops the machine; a failed auction posts 7,500¢
   once.
7. **Repeatable** — relisting after a failed sale does not re-charge if the
   listing is still open; a second year's sale still prices from condition/hours.

## Notes

- **SUB-07**: the 4 %/yr age band named in the prompt is not wired (the shared
  appraisal uses 5 %/yr), and the two named auction-age constants have no
  readers. The subsoiler never stamps `acquisitionYearIndex` (only `bulk_tank`
  does), so auction age depreciation is 0 for the subsoiler.
- A leased subsoiler returns at expiry with no proceeds and zero NAV.
