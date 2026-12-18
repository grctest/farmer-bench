# Stage 5 — Expiry and repeatability

**Verdict: partial.** Expiry is deterministic and suppression is driven by the strongest active
release and floored by `Math.max(MIN_SUPPRESSION, 1 − efficacy)`. But the window is a day-of-year
window clamped at 365 and gated on the same `yearIndex`, so a late-season release gets fewer than
28 days and every release silently winter-kills at rollover.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `release_beneficials`; reads via `scout_field` / observation | source-verified |
| Registration/availability | as stage 2 | source-verified |
| Handler | no expiry logic in the handler; the predicate is evaluated by each reader | source-verified |
| Engine mutation | record creation only (`untilDay`, `releasedYearIndex`, `releasedDay`) | source-verified |
| Scheduler/Night caller | `tick.ts#runTick` does not touch beneficials; `clock.ts#advancePhase` rolls day 365 → day 1 of the next year (lines 120–130) | source-verified |
| Persisted state | `BeneficialRelease {id, beneficialId, releasedYearIndex, releasedDay, untilDay}` | source-verified |
| Invariants | `releasedDay ≤ untilDay ≤ 365`; active count ≤ 6; ids unique (`invariants-extra.ts:485–513`) | source-verified |
| Observation | active view filters by the predicate; expiry alert within 3 days | source-verified |
| Ledger/NAV | no expiry posting; the expense was posted at release | source-verified |

## Window mechanics (source-verified)

`src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease` (75–84) requires all of:

- `release.releasedYearIndex === clock.yearIndex` (so any rollover kills the release),
- `clock.day >= release.releasedDay`,
- `clock.day <= release.untilDay`.

`releaseBeneficials` sets `untilDay = Math.min(365, clock.day + profile.persistenceDays − 1)`
(line 183). Mid-season (e.g. day 180) this is exactly 28 inclusive days. Released on day 350 it is
16 days; on day 365 it is 1 day. The tool does not warn, does not return `daysRemaining`, and no
notice is emitted when the year rolls over and suppression stops.

Cap counting uses the same active predicate (`beneficials.ts:148–154`,
`invariants-extra.ts:490–492`), so a previous year's records do not block the next season's six
releases: the winter-kill is what makes the second cycle repeatable. The records themselves stay
in `field.beneficials` until the next release rewrites the list as `[...active, release]`
(line 200), which also discards earlier-year history.

## Suppression floor (source-verified)

`beneficialSuppression` and `beneficialFieldFactor` both end with
`Math.max(MIN_SUPPRESSION, Math.round((1 − strongest) × 1000) / 1000)` (lines 296–298, 376–378).
This is a floor, not a cap: with efficacy 0.25 the value is 0.75; the floor only binds when a
profile's efficacy exceeds 0.6, which no current profile does (max 0.4 → 0.6). The strongest
active release wins, so two releases targeting the same pest do not compound.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 28-day inclusive window mid-year | source-verified | `untilDay = day + 28 − 1`, predicate inclusive |
| Late release is shorter than 28 days | source-verified | `Math.min(365, …)` |
| Year rollover deactivates the release | source-verified | `releasedYearIndex === clock.yearIndex`; `advancePhase` |
| Floor, not cap | source-verified | `Math.max(MIN_SUPPRESSION, 1 − efficacy)` |
| Strongest release only | source-verified | `strongest = Math.max(...)` |
| List survives a tick | source-verified | no tick system writes `field.beneficials` |
| List survives a year boundary but not as active | source-verified | predicate + no pruning at rollover |
| Invariant holds after rollover | source-verified | cap counts active only |
| Expiry alert only while active | source-verified | `beneficialExpiryAlerts` uses the active view |

## Stage assessment

- Expiry is deterministic and replay-safe: no RNG, no clock mutation.
- Repeatability across seasons is source-supported (active-only cap), but the effective window can
  be shorter than advertised late in the year, with no warning.
- Second-season history is lost at the next release, so an agent cannot review last season's
  releases.

## Findings

- **BEN-05 (Low)** year-boundary clamp / silent winter-kill (preserves prior id BEN-M3).
- **BEN-07 (Low)** expired records linger until the next release, then all history is dropped.
