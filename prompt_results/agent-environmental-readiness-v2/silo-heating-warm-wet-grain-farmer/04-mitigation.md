# Stage 4 — Mitigation

Question: does aeration or drying change the persisted conditions enough to clear the heating flag?

## What works

- **source-verified** aeration (`aerateGrainLot`) lowers moisture and rewrites the storage-quality moisture copy, and `clearWetClockIfDry` clears the wet-holding clock once the lot is dry; drying (`dryGrainLot`) resets the loss share, moves moisture and restarts the aging clock. Either input can push a lot below the gate.
- **source-verified** the heating predicate reads the lot's persisted moisture/hours each Night, so mitigation genuinely clears the flag on the next pass.
- **source-verified** aeration and drying both post real costs (fan utilities, dryer fuel), so mitigation is a priced trade-off.

## Gaps

- Aeration with humid ambient air can *raise* moisture (no guard), which keeps or worsens heating while charging fan cost.
- The wet-holding clock only clears when moisture is dry; cooling alone (aeration on a cold night) lowers temperature but the clock keeps running.
- Bin prep (baiting) changes spoilage, not heating.

## Fix

- Refuse aeration when projected moisture rises above the lot's current value, and let aeration hours also reduce an "effective holding hours" term (cooling credit).

## Evidence

source-verified.
