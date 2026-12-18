# Stage 7 — Profit

Question: does a fixed-seed year make drainage repairs consequential?

## What works

- **source-verified** the loop is priced end to end: installation is 95,000 cents/acre
  (`src/farmbench/engine/tile-drainage.ts:69-75`), a blowout repair is 8% of that
  (`559-570`), a blowout cuts effective drainage to 15% (`185-203`), drainage changes
  waterlogging stress, trafficability and soil-water removal, and the sediment debit removes
  N/P/K and organic matter. Repair cash reduces `finance.cashCents`, which is a NAV bucket
  (`src/farmbench/engine/scoring.ts:838-877`), so repairs are NAV-consequential.
- **source-verified** soil quality (N/P/K sufficiency) is a signed NAV bucket
  (`scoring.ts:579-627`), so the erosion debit also reaches NAV through soil nutrients and
  through yield.
- **source-verified** annual tile+waterway maintenance is charged to `utilities` on day 1
  (`src/farmbench/engine/automation.ts:384-424`), so the tile carries a recurring cash cost.
- **source-verified** the `storm-tile-blowout-farmer` counterfactual exists in the lens
  registry (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1049-1052`), and the
  published lens set is scored pairwise on a fixed seed (`lat.md/scoring.md:89-103`).

## Gaps

- **source-verified** the named lens is a soil-fertility proxy: it patches the first field's
  `soil.N/P/K` `FERTILE` vs `DEPLETED` (`lifecycle-drivers-environmental.ts:746-761,
  1049-1052`) and never touches `drainage`, never arms a storm and never posts a repair. It
  does not demonstrate the payoff of repairing (F5).
- **source-verified** blowout is a per-night roll with no storm gate or cooldown (N3, F3), so
  the profit difference between a tiled farm and an untitled one is dominated by near-certain
  annual repair costs rather than by storms; a fixed seed may produce several blowouts on one
  field.
- **source-verified** the maintenance charge restores nothing (N7), the waterway benefit is
  unobservable (N1), and the queued repair order needs a construct machine the opening fleet
  lacks (stage 4), so the order path's labour/machine opportunity cost only exists after a
  further purchase.
- **source-verified** repairs are capitalised to the `structures` ledger account while NAV
  ignores that balance (N11), so the balance sheet and the score tell different stories about
  the same repair.
- **committed-artifact** the reference baseline was not regenerated or checked in this pass;
  no season was run.

## Fix

- Add a paired `tile_repaired`/`tile_blown` lens with a 365-day horizon, a NAV metric and a
  repair-cash step, and regenerate the reference artifact (F5).
- Recalibrate the nightly probability and add the cooldown (N3, F3) so a storm, not the base
  roll, is the driver.
- Make maintenance restore condition (N7) and align the ledger/NAV treatment of repairs (N11).
