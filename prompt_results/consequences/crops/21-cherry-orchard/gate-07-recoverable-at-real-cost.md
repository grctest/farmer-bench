# Gate 7 — Recoverable at real cost

Verdict: **PASS (source-verified; runtime not re-probed)**. Every negative block state has a reachable, paid, bounded recovery: prune clears frost injury, thin resets crop load within the window, harvest produces the grade, sell converts the lot to cash, and removal releases the worn structure basis. No action silently restores full grade, yield or establishment value.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; schemas in `perennialBlockToolEntries`. |
| Registration/availability | All admitted; phase M/A/E; owner-hour gate; engine window gates. |
| Handler | `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`. |
| Engine mutation | Care stamps; frost cleared; lot created; lot consumed; block/structure removed; field history/removal year. |
| Scheduler/Night caller | None for recovery; budget resets at Night (`workedHoursToday: 0`). |
| Persisted state | Season/year stamps, frost 0 stamp, lot removal, removal year, structure removal. |
| Observation/alert | Alerts name the recovery tool; `perennialBlockView.removal` previews the paid exit. |
| Recovery action | As tabulated below; bounded once per season/year/call. |
| Buyer/disposal gate | Grade/lien gates prevent free recovery via sale; paid disposal clears refused grade. |
| Ledger/NAV settlement | Recovery posts its labor/cash or salvage exactly once; no free restoration line. |
| Exact source symbols | `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockRemovalPreview`. |
| Evidence class | source-verified. |

## Recovery matrix

| Damage / omission | Reachable recovery | Cost | Bounded / once-only | Residual damage |
|---|---|---|---|---|
| Missed dormant prune | `prune_perennial_block` in 355–65 | `max(1, round(acres × 26_000))` cash + 2 owner hours | Once per dormant season (`careSeasonStartYear` stamp) | Missed season's ×0.85 drag applies to that season's harvest; a later prune does not retroactively restore it. |
| Overloaded block (`cropLoadPct > 68`) | `thin_perennial_fruit(fieldId, 68)` inside 105–165 | `max(1, round(acres × 28_000))` cash + 2 owner hours | Once per crop year; a second call is refused; **cannot** be corrected again in the same season after a bad thin | The current season's factor carries the overload; the load persists until the next in-window paid thin. |
| Frost/winter injury | `prune_perennial_block` in the dormant window | prune charge | Sets `frostInjuryPct: 0` and stamps `lastFrostInjuryYearIndex = clock.yearIndex` (no re-stamp that year) | Lost yield for that season is not refunded; the injury stamp is cleared for following bearing. |
| Juvenile block (age < 5) | none; wait | — | `harvestBlock` returns `NOT_BEARING`; no cash/time shortcut | Cannot monetise in 365- or 730-day horizon (correct). |
| Skipped bearing year (no harvest) | `harvest_perennial_block` if still in the same year; otherwise none | 3 owner hours | Coming harvest back-fills skipped markers for prior bearing years (`backfillSkippedYears`) | No pre-harvest cost; history gap marked only at the next harvest (F1). |
| Harvested low-grade lot (`sample`) | paid disposal via outlet (`disposePerennialFruitLot`) | `FRUIT_DISPOSAL_COST_CENTS = 2_500` flat (debit `losses`) | Lot removed once; retry `NO_SUCH_LOT`; no cash minted | Cannot be upgraded, donated for value, processed, or sold past the grade; the 2,500 remains a documented gap floor versus the 0.65 book value it carries in NAV (F2). |
| Block no longer wanted | `remove_perennial_block` | 2 owner hours; salvage credited **at carried structure resale** (not undepreciated cost) | Structure/block removed once; a second call `NO_PERENNIAL_BLOCK` | Removal haircut = `fullResaleValueCents − salvageValueCents`; `lastPerennialRemovalYearIndex` blocks same-year replant. |
| Pledged structure / lot | `pay_off_lien` / `release_lien` via lender | repayment/ledger | `lienSaleGuard` refuses sale/removal until release | No free bypass through `removeBlock`; disposal path lacks the guard (F7). |

## Recovery cost arithmetic (A = 1 acre)

- Plant care over one bearing season: prune 26,000 + thin 28,000 = 54,000¢; harvest cash cost is zero (owner hours 3 only); total cash care cost 54,000¢.
- Establishment is 2,000,000¢; recovery of capital via removal after 5 years is at most 1,400,000¢ (70% condition after 60 monthly wear ticks). The 600,000¢ shortfall is not refundable by any tool.
- Full bearing gross at grade US No. 1 is ~900,000¢/acre/year; a missed-prune US No. 2 lot is ~578,000–596,000¢; a missed-prune + 100% load sample lot is refused and costs 2,500¢ to dispose.

## Bounded recovery checks

- `pruneBlock` refuses outside the window and refuses a duplicate season **before** charging.
- `thinFruit` refuses outside the window, refuses a duplicate year, and validates finite `0..100`.
- `harvestBlock` refuses `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT` and same-day establishment before creating a lot.
- `sellPerennialFruitLot` consumes at most the lot quantity and refuses non-positive / non-safe-integer prices; a retry cannot double-post.
- `disposePerennialFruitLot` is the single paid disposal and removes the lot.
- `removeBlock` refuses a missing structure (`UNKNOWN_STRUCTURE`) or a lien and credits only the carried resale.
- No "repair" or "restore" tool exists for a block, and no action raises `cropLoadPct` above target for free benefit; the only work outputs are bounded by the factors in Gate 3.

## Gate verdict

**Pass.** Recovery is reachable, once-only and priced. Two caveats: the thin guard prevents a same-season correction; and the "no action silently restores full grade/yield" rule is partially broken for the recovered **sample** lot's NAV (it retains book value while being unsellable, F2).
