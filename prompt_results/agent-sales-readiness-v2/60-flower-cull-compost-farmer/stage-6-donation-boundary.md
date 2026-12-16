# Stage 6 - Donation boundary

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES` (477), `#traceabilityComplete`, `src/farmbench/engine/community.ts#donationOutletDecision`, `#resolveDonationLot`, `#deriveDonationTransferId`, `#counterpartyKindForNeighbour`, `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`.

## What works

- The food-bank outlet routes through the shared outlet block; `cull` is in `UNSOUND_LOT_GRADES`, so a cull/unsound flower lot is refused before any standing credit or donation receipt is written.
- Eligibility comes from the neighbor's catalog kind (`food_bank`/`town`), never a caller label; the transfer id is engine-derived (`donation-<year>-<day>-<neighbour>-<sourceId>`), donations are capped at 1,000 units/day and reset nightly, and donated standing is neutralized in the environmental NAV bucket so a gift cannot book a free NAV credit.

## What is broken

No laundering path found: an unsound cull lot cannot earn donation standing.

## Fix

None.
