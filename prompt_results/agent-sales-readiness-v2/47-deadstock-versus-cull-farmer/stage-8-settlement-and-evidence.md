# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash/NAV while deadstock stays a cost path?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cull cash settlement | registry-livestock.ts:2903-2950 | source-verified | Real in source |
| Deadstock cost settlement | waste-system.ts:635-679; livestock-husbandry.ts:1562-1594 | source-verified | Real in source |
| Deadstock revenue | none — rejected (stage 7) | source-verified | Zero |
| 365-day landing | not re-probed | not re-probed | Unverifiable here |

## Trace

Source shows the cull path credits cash and the deadstock path debits cash (duty/compounding) with no revenue leg. No run was executed under the brief.

## Agent view

- **Works:** the economic separation is real in source.
- **Broken:** runtime magnitude unverified.
- **Fix:** run an authorised seed-42 probe that (a) sells one cull and (b) lets one carcass go overdue, and diff cash/NAV.
