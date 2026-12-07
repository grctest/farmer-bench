# Stage 6 - Calving

Do assisted conceptions pass through gestation, scheduled/Night birth processing, live births, colostrum reserves and herd value?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `advanceHerdGestation` and birth processing are in the livestock tick (`src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`). |
| Reachable | Pass | Timed AI and successful transfers set the same `breeding` seam used by natural service. |
| Executed | Pass | `breeding.daysBred` advances on Night; calving window uses `BREEDING_WINDOWS`. |
| Effective | Pass | Live births flow through `recordHerdBirth` (`src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`); colostrum reserve is banked by the parturition handler (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1444-1559`). |
| Observable/recoverable | Pass | `get_herd_status` reports breeding/colostrum. |
| Settled/durable | Pass | Herd head and value persist; donor genetics ride the recipient. |
| Repeatable | Pass | One pregnancy per breeding window. |

## Trace

- Public tool/action: `manage_livestock action=parturition|calving` and automatic Night birth.
- Registration/availability: husbandry handler table.
- Handler: `parturitionLivestock`; Night gestation advance.
- Engine mutation: herd head, breeding reset, colostrum, value.
- Scheduler/Night caller: `advanceHerdForTick`.
- Persisted state/invariants: `breeding`, `colostrumReserveL`.
- Observation/alert: calving risk/colostrum status.
- Ledger/NAV: herd value.
- Source symbols: `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`, `#gestationLossProbability`, `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`.
- Evidence class: source-verified.

## Notes

Assisted pregnancies enter the same gestation path as natural service exactly once: the protocol/transfer only sets `breeding.status='bred'` with `daysBred: 0`, and `breeding.daysBred` is the single birth authority. The transfer's scheduled row is `forecastOnly: true`, so it cannot double-count a birth.
