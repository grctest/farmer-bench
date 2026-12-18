# Stage 5 — Switch discipline

**Stage result: Partially functional.** The nightly `rationSwitchPenalty` is
state-derived (7-day window, 0.6 health/day), and relabelling cannot hide a real
component change. However the feed handler still reads a caller-declared
`transitionDays`; passing `>= 7` suppresses both the acidosis hazard and the
persisted change stamp, so the nightly penalty sees `null` and never fires (TMR-01).

## Gate classification

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=feed` accepts `transitionDays`/`transition_days` (tool description l.97; schema key in `input-schema-fallbacks.json`) |
| Reachable | pass | `rationChanged` is derived from persisted `herd.feedLot` vs requested ration/components |
| Executed | partial | stamp written **only** when `abrupt` (caller `transitionDays < 7`); otherwise omitted |
| Effective | partial | nightly penalty/observation read the stamp; caller can prevent it being written |
| Observable | pass | switch card publishes `daysLeft`, `daysOnRation`, `healthPenaltyPerDay` when a stamp exists |
| Settled / durable | pass | stamp persisted on `FeedLotIdentityState`, invariant-checked |
| Repeatable | partial | same evasion repeats on every later switch |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `manage_livestock action=feed` | `registry-livestock.ts` l.676–725, l.970–989 | `rationChanged` from `priorLot`; `transitionDays` from caller; `abrupt = rationChanged && transitionDays < 7`; stamp written only if `abrupt` | `livestock-husbandry.ts#herdDiscipline` l.355–370 computes `lastChange` from `feedLot.lastRationChangeYearIndex/Day` and applies `rationSwitchPenalty` | `observe-alerts.ts#herdRationProjection` l.4090–4113 publishes `switchPenalty` | none directly; health/gain effect only | `livestock-ration.ts#rationSwitchPenalty` (l.444–456), `#RATION_TRANSITION_DAYS=7` (l.438) | source-verified |
| acidosis hazard | `registry-livestock.ts#assessFeedHazard` call l.720–725 | applies `healthPenalty` 4 / `valueFactor` 0.85 when `abruptSwitch` | n/a | hazard code in feed result | none | `livestock-ration.ts#assessFeedHazard` l.409–416 | source-verified |

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Transition window is published (7 days) | source-verified | `livestock-ration.ts#RATION_TRANSITION_DAYS` l.438 | **supports** |
| Nightly penalty uses persisted ordinal, not a caller value | source-verified | `rationSwitchPenalty({lastChangeOrdinal, clockOrdinal})` l.444–456; `livestock-husbandry.ts` l.355–366 | **supports** |
| Relabelling cannot hide a component change | source-verified | `registry-livestock.ts` l.678–688 compares requested `rationId` and component set against `priorLot.components`; either difference sets `rationChanged` | **supports** |
| Caller can evade the penalty by declaring a 7-day transition | source-verified | `registry-livestock.ts` l.689–696 `transitionDays = numberArg(...)`; `abrupt = rationChanged && transitionDays < 7`; l.983–988 stamp only when `abrupt`; with no stamp `rationSwitchPenalty(null, …)` returns `{active:false}` (l.448–450) | **contradicts discipline** (TMR-01) |
| Switch days are observable | source-verified | `observe-alerts.ts` l.4096–4113 (`daysLeft`, `daysOnRation`, `endsYearIndex/endsDay`) | **supports** |
| No double-charge of the acidosis penalty | source-verified | acidosis is a one-time feed-time health/value haircut; nightly `rationSwitchPenalty` is a bounded 7-day health drain; both depend on the same `abrupt` stamp | **supports** |

## Resolved since prior audit

- The prior "caller `transitionDays` evades the switch penalty" finding is **partly
  resolved**: `rationSwitchPenalty` itself no longer accepts `transitionDays` and
  reads only persisted dates. The evasion survives because the persisted change
  stamp is still gated on the caller arg in `registry-livestock.ts`. TMR-01 is
  therefore re-reported with the exact current mechanism.

## Findings touching this stage

TMR-01 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
