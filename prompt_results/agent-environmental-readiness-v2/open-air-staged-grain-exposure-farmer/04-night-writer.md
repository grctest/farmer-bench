# Stage 4 — Night writer

Question: does the shrink ledger post the loss once and regrade the lot, not merely describe it?

## What works

- **source-verified** the market Night pass subtracts the loss from lot quantity, recomputes value, ages the grade (`grainGradeAfterAging` plus storage-settlement grade), and emits a notice with the realized loss cents and an enabling tool. The lot is the same object NAV and the outlets price.
- **source-verified** the shrink is posted once per Night per lot (the pass runs once per startup day), and the lot's `storageQuality.storageLossPct` carries the accumulated shrink so a second reader cannot double-charge.
- **source-verified** the heating loss (silo) and the open-air/wet-bin loss compose additively in the same quantity adjustment, with one unit value.

## Gaps

- The loss is deducted from quantity but the value is `quantity × unitValue`, so the ledger's inventory carry (if any) must post separately; the notice reports cents but the ledger entry is the finance Night's inventory-carry path, which is a different subsystem. The agent cannot see one combined posting.
- No weather term: a rainy staged night loses the same as a dry one (the exposure rate is flat 0.001/day).

## Fix

- Fold a rain/humidity factor into the staged exposure rate from the live weather read, and tag the shrink notice with the ledger posting id.

## Evidence

source-verified.
