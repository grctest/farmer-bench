# Stage 3 — Gestation

Follow `advanceHerdGestation` through the Night livestock tick.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | Internal engine pass (no direct tool). |
| Reachable | Runs at Night for a bred herd. |
| Executed | `advanceHerdGestation` (livestock-breeding.ts:241) returns `{}` unless `phase === 'night'` (line 263); calls `advanceGestation` (line 285). |
| Effective | Birth when `daysBred + 1 >= BREEDING_WINDOWS[species].gestationDays` (advanceGestation:80-86). Pregnancy loss from `gestationLossProbability` (line 296). |
| Observable/recoverable | Due-date alerts via observe-alerts.ts:1741. |
| Settled/durable | Breeding status resets to open, head increases by litter, `litterAccumulator` carries the fraction (lines 328-343). |
| Repeatable/economical | Rebreed interval enforced by handler. |

## Per-stage trace

- **Tool/schema:** none (Night pass).
- **Handler:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  calls `advanceHerdGestation` at livestock-tick.ts:787.
- **Engine mutation:** `breeding`, `head`, `daysSinceBirth`, `lactationDay`,
  `litterAccumulator`, farrowing timestamps.
- **Scheduler/Night caller:** livestock tick inside the Night passes.
- **Persisted state/invariants:** herd seam; `assertLivestock`.
- **Observation/alert:** calving-due alert (forecast).
- **Ledger/NAV:** herd head value via scoring.
- **Source symbol:** `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`,
  `#advanceGestation`, `#advanceHerdGestation`,
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Evidence class:** source-verified.

## Notes

The clock that actually triggers birth is the herd's `daysBred` counter in
`advanceGestation`, not the scheduled `parturition` item. Both derive from
`BREEDING_WINDOWS[species].gestationDays`, so they agree by construction, but
the scheduled item is a forecast (`forecastOnly`) and is not consumed to fire
the birth. Caller `gestationDays` is ignored by the breed handler, so a caller
cannot desynchronise them.
