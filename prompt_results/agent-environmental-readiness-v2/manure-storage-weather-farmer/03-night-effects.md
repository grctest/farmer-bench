# Stage 3 — Night effects

Question: does the Night pass charge overflow and cure compost with booked turn labour?

## What works

- **source-verified** `advanceManureStorageNight` distributes accepted kilograms across facilities in proportion to headroom (`acceptedKg × headroomKg / capacityHeadroomKg`), so a single facility cannot absorb everything while others stay empty (the prompt's "even fill split").
- **source-verified** when the pool exceeds headroom, each full facility pays its kind's `overflowFineCents` **once** (guarded by `manureOverflowMarks`) and emits a `MANURE_OVERFLOW` notice; the mark clears once the level falls below capacity × (1 − freeboard).
- **source-verified** uncured windrows get a seeded compost temperature draw on the `manure.compost` stream; the cure transition at Night books `COMPOST_CURE_LABOUR_HOURS` (lat.md `environmental-systems#Waste handling`) and `turnCompost` books the turn labour.
- **source-verified** the Night pass is in the canonical systems and reads `dailyWeather`/`weatherForStateRead` for frozen-ground context.

## Gaps

- Overflow beyond capacity is clamped (excess is simply lost from the pool with a fine), not routed to a second facility or a spill liability.
- Compost temperature is a Bernoulli + noise draw, independent of ambient weather (a frozen winter windrow cures at the same odds as a summer one).

## Fix

- Route overflow to any facility with headroom before fining, and scale the compost temperature/odds by ambient temperature from the weather read.
