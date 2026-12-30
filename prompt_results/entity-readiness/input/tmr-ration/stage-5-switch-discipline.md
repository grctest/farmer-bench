# Stage 5 — Switch discipline

## Claimed reality

Changing to or from the TMR incurs the published penalty on the documented
transition days and cannot be evaded by relabelling.

## Trace

| Link | Where | Evidence class |
|---|---|---|
| Published transition window | `src/farmbench/engine/livestock-ration.ts#RATION_TRANSITION_DAYS` = `7` (`:438`) | source-verified |
| Penalty authority | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (`:444-458`): active while `0 <= elapsed < 7`, `healthPenaltyPerDay = 0.6` | source-verified |
| Change detection | `registry-livestock.ts:690-702`: `rationChanged` compares prior `feedLot.components` (and `rationId`); `abrupt = rationChanged && transitionDays < 7` | source-verified |
| Caller input | `transitionDays` read from tool args (`registry-livestock.ts:695-698`), default `0`, advertised in the `manage_livestock` description | source-verified |
| Stamp write | only when `abrupt`: `feedLot.lastRationChangeYearIndex/Day = clock` (`registry-livestock.ts:988-994`) | source-verified |
| Night consumer | `herdDiscipline` reads `lastRationChange*`, calls `rationSwitchPenalty`, adds `0.6` health/day and an acidosis notice (`livestock-husbandry.ts:356-375`) | source-verified |
| Observation | `herd.ration.switchPenalty` with `active`, `daysOnRation`, `daysLeft`, `endsYearIndex/Day`, `healthPenaltyPerDay` (`observe-alerts.ts:4925-4950`) | source-verified |

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Switch to a mixed TMR from hay stamps the change | yes when `transitionDays < 7` (default) | `registry-livestock.ts:690-702`, `:988-994` | source-verified |
| Published 7-day window enforced | yes — from persisted stamp | `livestock-ration.ts:438-458`, `livestock-husbandry.ts:356-375` | source-verified |
| Penalty cannot be evaded by relabelling the ration | mostly — a new `rationId` or component set counts as a change (`:690-702`) | source-verified |
| Penalty cannot be evaded by caller argument | **no** — passing `transitionDays: 7` (or greater) suppresses the stamp entirely | `registry-livestock.ts:695-702` | source-verified (TMR-01) |
| Penalty reaches yield/gain | **no** — only health (`0.6/day`, `rationSwitchPenalty`); no gain or yield multiplier | `livestock-ration.ts:444-458`, `livestock-husbandry.ts:365-375` | source-verified |
| Transition state disclosed | yes — `herd.ration.switchPenalty.daysLeft` etc. | `observe-alerts.ts:4925-4950` | source-verified |

## Defect detail (TMR-01)

`manage_livestock` feed derives `abrupt` from the caller's own
`transitionDays` number: `const abrupt = rationChanged && transitionDays < 7`
(`registry-livestock.ts:702`). A caller who switches a dairy herd from a forage
ration to a TMR and passes `transitionDays: 7` gets `abrupt = false`, nothing is
written to `feedLot.lastRationChange*`, and the Night pass sees no active
switch. No persisted transition-in-progress record exists to validate the
caller's claim, so the published 7-day acidosis penalty is purely
self-reported. The engine already treats `lastRationChange*` as the single
authority in `herdDiscipline`; the only missing seam is making the write
state-derived.

## Verdict

**Not functional.** The published discipline exists in the engine and is
observable, but it cannot be enforced because the only writer of the transition
stamp is a caller-supplied number. A correct caller passes the default and
receives the penalty; any caller that supplies `transitionDays >= 7` does not.
See TMR-01 in [findings-and-fixes.md](findings-and-fixes.md).

## Next enabling tool

`manage_livestock action=feed` (the one write path for `lastRationChange*`),
`get_observation` (`herd.ration.switchPenalty`).

