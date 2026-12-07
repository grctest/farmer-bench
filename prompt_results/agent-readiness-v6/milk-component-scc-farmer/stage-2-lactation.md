# Stage 2 - Lactation

Do daily milk, milking frequency, the 305-day lactation, dry-off economics/timing, automatic dry cows and the parlor/robotic prerequisite work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `dailyMilkKg`, `lactationCurveFraction`, `shouldDryOff`, `dryOffEconomics`, `rebreedingStatus` are exported (`src/farmbench/engine/dairy-operations.ts`). |
| Reachable | Pass | `manage_livestock action=dry_off|set_milking` are in the husbandry handler table (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1565,1574`). |
| Executed | Pass | Night tick advances lactation and auto-dry via `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts`). |
| Effective | Pass | Daily yield scales by curve and sufficiency; dry-off ends lactation. |
| Observable/recoverable | Pass | Herd status reports lactation day and yield. |
| Settled/durable | Pass | Lactation state persists on the herd. |
| Repeatable | Pass | Per-season cycle. |

## Trace

- Public tool/action: `manage_livestock action=dry_off|set_milking`; `manage_dairy`.
- Registration/availability: husbandry handler table.
- Handler: `dryOffLivestock`, `setMilkingLivestock`.
- Engine mutation: `lactationDay`, milking settings, yield.
- Scheduler/Night caller: `advanceHerdForTick`.
- Persisted state/invariants: lactation seam.
- Observation/alert: herd/dairy status.
- Ledger/NAV: dry-off economics read.
- Source symbols: `#dailyMilkKg`, `#lactationCurveFraction`, `#shouldDryOff`, `#dryOffEconomics`, `#rebreedingStatus`.
- Evidence class: source-verified.

## Notes

Manual and automatic dry-off converge on the same lactation state; the handler and Night path were both traced to `advanceHerdForTick`/`dryOffLivestock`.
