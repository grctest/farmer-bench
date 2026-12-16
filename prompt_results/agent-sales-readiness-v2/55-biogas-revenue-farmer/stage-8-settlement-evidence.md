# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `settleBiogasRevenue` ledger postings, `applyDigestate` soil write, `scoring.ts#computeNav` (structures via `structureNavBasisCents`, inventory, obligations).

## What works

In one 365-day year an agent can build (cash out, structure and payable in), settle (cash in, inventory in), apply digestate (inventory out, soil N up) and retire (structure out, proceeds in, payable discharged). Every leg is a balanced ledger posting with a once key, and the terminal NAV sees the structure, the inventory, the soil nutrient and the remaining payable - a real multi-step value flow, not a notice.

## What is broken

- The flat revenue does not respond to herd or power after construction (stage 3).
- The reported `revenueCents` does not equal the cash delta (stage 4).
- The structure-sale bypass (stage 5) can realize the asset twice.

## Fix

See F55-1..F55-3.
