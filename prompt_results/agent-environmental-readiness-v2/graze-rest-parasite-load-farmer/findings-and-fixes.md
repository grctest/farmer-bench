# Findings and fixes — graze-rest parasite load

Verdict **READY-WITH-GAPS**: the central dead-seam suspicion is resolved (the herd tick reads the load), but some loop closures are missing.

## F1 [Medium] Load gain uses planned animal-days
- **Where:** `src/farmbench/engine/grazing.ts#grazePaddock` (`PARASITE_GAIN_PER_GRAZE_DAY * demand.days`).
- **Why:** residual-limited intake can consume less than planned while the load rises by the planned days; the prompt notes it.
- **Fix:** accrue from actual consumed forage/head-days.
- **Evidence:** committed-artifact (prompt note) + source-verified `demand.days` use.

## F2 [Medium] FEC draw ignores the paddock load
- **Where:** FEC sampling in the husbandry/parasite handlers vs. `fecTargetEpg` in `parasiteLoadForHerd`.
- **Why:** the diagnostic cannot confirm the load it is supposed to track.
- **Fix:** key the egg-count draw on the paddock load (the target is already derived).
- **Evidence:** source-verified (target derived) + committed-artifact (prompt note for the draw).

## F3 [Medium] Drench never lowers pasture load
- **Where:** `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy` and the treatment handlers (animal-side only).
- **Why:** the pasture stays contaminated, so rotation plus drench under-delivers.
- **Fix:** after a drench, reduce the paddock load (with a refugia floor).
- **Evidence:** committed-artifact (prompt note) + source-verified (no paddock write in the treatment path).

## F4 [Medium] No paired grazing lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `graze_continuous`/`graze_rotational` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F5 [Medium] Health penalty is derived but not debited
- **Where:** `parasiteLoadForHerd.healthPenaltyPerDay` vs. `src/farmbench/engine/livestock-tick.ts:874-919` (intake and realized loss only).
- **Fix:** subtract the penalty from herd health on the Night tick.
- **Evidence:** source-verified.

## F6 [Low] Rest decay is weather-blind
- **Where:** `src/farmbench/engine/grazing.ts#decayParasiteLoad` and `advancePaddocksNight`.
- **Fix:** scale by larval mortality from temperature/moisture.
- **Evidence:** source-verified.

## Verified working

- **source-verified** graze days raise the bounded load; rest days decay it exponentially.
- **source-verified** the nightly rest clock runs and a long rest visibly lowers the load.
- **source-verified** the herd tick consumes the load: intake factor in yield and a booked realized loss on Night.
- **source-verified** paddock allocation is validated and the rotation rest gate is enforced.
