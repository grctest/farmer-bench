# Stage 5 - Growth

Compare `growth_curve` with persisted weight, condition and reserves after the tick.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock action=growth_curve` (`src/farmbench/tools/livestock/livestock.ts:91`). |
| Reachable | Pass | Livestock prerequisite. |
| Executed | Pass | `advanceHerdForTick` applies gain; optional `advanceHerdDetail` when a detail seam exists (`src/farmbench/engine/livestock-tick.ts`). |
| Effective | Pass | `feedForGainKg` (`src/farmbench/engine/calibrated-livestock.ts`) and `weightAtAgeKg` (`src/farmbench/engine/livestock-growth.ts`) feed `gainMultiplier` from `herdDiscipline`. |
| Observable | Pass | Weight/condition readable via `get_herd_status` and `growth_curve`. |
| Settled | Pass | Weight/condition persisted on the herd. |
| Repeatable | Pass | Deterministic per tick. |

## Trace

- Tool/schema: `growth_curve` action.
- Handler: `manageLivestock` -> growth read / detail advance.
- Engine mutation: `avgWeightKg`, condition, reserves.
- Scheduler/Night caller: `advanceHerdForTick` (and `advanceHerdDetail` when selected).
- Persisted state/invariants: herd state bounds.
- Observation/alert: BCS trend and condition alerts.
- Ledger/NAV: herd valuation via `computeNav`.
- Source symbols: `feedForGainKg` `src/farmbench/engine/calibrated-livestock.ts`,
  `weightAtAgeKg` `src/farmbench/engine/livestock-growth.ts`,
  `advanceHerdForTick` `src/farmbench/engine/livestock-tick.ts`.
- Evidence class: source-verified.

## Notes

Feed-for-gain, phase gain, heat and condition math all have live consumers in the tick and feed
the herd's production/valuation, not just a response. Fully functional at source level.
