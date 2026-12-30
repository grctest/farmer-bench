# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## The settlement path

`sell_direct` → `settledLotPriceCents` (`market-sale-paths.ts#settledLotPriceCents`)
→ `sellSpotLot` (`engine/markets.ts#sellSpotLot`) posts the cash/sales ledger
entries → `postLedgerEntry` for packing labour → `recordBuyerSale` for
reputation. The cash price is the channel price (base × standing-scaled premium)
after grade and storage dockets; receivables are not created (direct channel is
a cash sale).

## Fixed-seed season probe (`probes/probe-direct-channel-season.seed1.ts`)

Setup (documented preconditions):
- seed 1, `competitors: false`, grid disabled;
- corn planted on F-001 at day 110 through the real dispatcher (work order
  completed);
- `lat.md`-unrelated growing days fast-forwarded: the stand is patched to
  `mature` and the clock jumps to the day-265 harvest window;
- harvest runs through the real `harvest_field` tool: lot
  `L-F-001-Z-01-corn-Y0`, **3,203 bu**, book value 1,383,696¢;
- the lot is dried to 12% and stamped grade `No.2` (precondition; the 5%
  default grade haircut applies because `No.2` is not a published table label).

The probe then walks days 265-271 (every phase ticked) and sells the lot through
`sell_direct` up to the 600-unit daily cap.

Observed (output `probes/probe-direct-channel-season.seed1.output.jsonl`):

| Measure | Value |
|---|---|
| sales | 6 (600 bu/day on days 265-269, 185 bu on day 270; 3,185 bu total) |
| over-cap attempt | `CAPACITY_EXCEEDED` after the 600th bu (`remaining: 0`) |
| total gross revenue | 1,365,445¢ |
| total packing labour | 143,325¢ |
| net cash from sales | 1,222,120¢ |
| cash (day 265 → after sales) | 9,858,724 → 11,063,979 |
| receivables at day 365 | 0 |
| NAV at day 265 (post-harvest) | 30,526,417 |
| NAV after the sale season | 30,289,790 |
| standing (blended) | 50 → 59 (raw delivery standing 48 → 55) |
| first sale | 600 bu @ 429, price 429 / base 433, labour 27,000 |
| last sale | 185 bu @ 437, price 437 / base 441, standing 57 |

The value is **not cosmetic**: 1,222,120¢ of net cash lands in the ledger, the
daily cap binds and rejects the 601st unit, labour is deducted, and buyer
standing moves 50 → 59 (premium 11% → ≈12.98%).

### Two caveats the season exposes

1. **The sale realised below the lot's book value.** Gross 1,365,445 against a
   1,383,696 book value plus 143,325 labour; NAV fell 236,627 over the six
   sale days (including daily operating costs). The direct channel premium did
   not recover the grade/storage haircut on this seed.
2. **Standing only drifted up; it was never awarded for on-time delivery** (see
   05-standing.md). Every sale took the −2 late penalty; the climb came from
   sale reputation, not fulfilment.

## What works

- Cash lands from a real settlement: the ledger cash balance increases by
  `revenueCents − labourCents` exactly (fast-arm: 51,100 − 4,500 = 46,600).
- Receivables are 0 because the direct channel is a cash outlet; the money is
  in `cashCents`, and NAV reflects the cash vs inventory book swap.
- The buyer-standing effect is observable (`buyerStanding` 50 → 59) and feeds
  the next premium (`effectivePremiumPct` 11 → 12.98; price 511 → 513 at
  standing 52).

## What is broken or missing

The settlement leg is sound; the defects are in the readout and the
standing/credit flip (findings 1, 2, 8 in `findings-and-fixes.md`). The direct
channel also cannot prove "on-time fulfilment" through its own tool, so the
intended +2 standing credit is not reachable through the sale loop.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `sell_direct` cash lands in the ledger | `runtime-probed` (seed 1; cash delta = revenue − labour) | pass |
| Receivables are 0 (cash sale) | `runtime-probed` (season) | pass |
| Daily cap binds and rejects over-capacity | `runtime-probed` (season, 601st bu `CAPACITY_EXCEEDED`) | pass |
| Labour is deducted | `runtime-probed` (season: 143,325¢) | pass |
| NAV reacts to the settlement | `runtime-probed` (season: 30,526,417 → 30,289,790) | pass |
| Buyer standing changes and feeds the next premium | `runtime-probed` (season: 50 → 59; 511 → 513 @52) | pass |
| On-time fulfilment credit is reachable in the season | `runtime-probed` (all sales −2) | **fail** |

