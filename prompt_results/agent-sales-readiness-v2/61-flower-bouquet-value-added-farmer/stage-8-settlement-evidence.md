# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `processValueAddedBatch` ledger (`:1086-1105`), `sellFinishedGoodLot` settlement, `advanceProcessingNight` write-down, `scoring.ts#computeNav`.

## What works

Over a 365-day year an agent can build a bouquet line (capital out, structure in), process a flower bunch lot into a finished kg lot (inventory transfer, labour/energy cash out), sell it at the register price times the grade factor (cash in, inventory out), or let it expire (60% haircut with a balanced write-down) and dispose of it (remaining write-off plus disposal cost). Every leg is a balanced ledger posting with a once key or a state gate; none is a notice-only step. The path is reachable with flower lots produced by the flower enterprise.

## What is broken

No settlement defect beyond the intake gap (stage 6) and the literal register (stage 4).

## Fix

See F61-1 and F61-2.
