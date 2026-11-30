# Stage 5 — Switch discipline (`tmr-ration`)

Changing to or from a ration stamps `lastRationChange` and incurs the published 0.6/day health penalty for `RATION_TRANSITION_DAYS = 7` through a live Night caller; relabelling with a new ration id does not evade the stamp.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Transition window | `RATION_TRANSITION_DAYS = 7` (livestock-ration.ts:374) | source-verified | present |
| Penalty helper | `rationSwitchPenalty` (:380-391): 0.6 health/day while elapsed < 7 | source-verified | present |
| Live caller | `livestock-husbandry.ts:364-379` stamps penalty from `feedLot.lastRationChange*` | source-verified | present |
| Stamp on change | `rationChanged` from rationId or component diff (registry-livestock.ts:507-519) → `lastRationChangeYearIndex/Day` (:747-752) | source-verified | present |
| Relabel evasion | changing `rationId` alone still flips `rationChanged` and stamps | source-verified | present |

## Complete trace

- **Public tool/action:** feeding with `rationId`/`ration_id` and `transitionDays` argument.
- **Registration/availability:** shared registry chain.
- **Handler:** computes `rationChanged` from prior lot versus requested id/components; stamps the change when abrupt.
- **Engine mutation:** stamp persisted on `feedLot`.
- **Scheduler/Night caller:** `rationSwitchPenalty` applied each Night inside the 7-day window.
- **Persisted state/invariants:** stamp survives ticks; `assertStateInvariants` at commit.
- **Observation/alert:** "abrupt ration switch still settling: acidosis watch" notice raised.
- **Ledger/NAV:** health penalty affects value; no extra posting.

## Related findings

None on this stage.

## Resolved / now-fixed

Switch penalty confirmed live and non-evadable by relabelling.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
