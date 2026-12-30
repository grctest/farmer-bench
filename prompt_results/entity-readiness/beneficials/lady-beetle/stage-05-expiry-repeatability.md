# Stage 5 — Expiry and repeatability

**Verdict: Functional on source; year-boundary truncation is a Low pricing
finding.**

## Audited entity and scenario

`lady_beetle`, seed `lady-beetle-audit-2026`, ruleset `realism_v1`, opening
`standard`, horizon 365 days. Persistence window is 30 days
(`BENEFICIAL_PROFILES.lady_beetle.persistenceDays`).

## Expiry predicate

`src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease` (line 75):

```
release.releasedYearIndex === clock.yearIndex &&
clock.day >= release.releasedDay &&
clock.day <= release.untilDay
```

- `releaseBeneficials` stores `untilDay = Math.min(365, clock.day + 29)`
  (line 185), so a day-1 release is active through day 30 (`daysRemaining`
  30 → 1), then drops out on day 31.
- Because `releasedYearIndex` must equal `clock.yearIndex`, a release never
  carries across the day-365 → year+1 boundary: it is winter-killed when the
  crop year rolls over. This is deterministic and independent of tick order.
- `untilDay` is clamped at 365, so a release late in the year produces a
  shorter window (e.g., day 350 → 16 days) while still charging the full
  per-acre price. This is L-01 in `findings-and-fixes.md`.

## Strongest-release and floor math

`beneficialSuppression` (line 489) loops all active releases that target the
given `pestId`, keeps the maximum efficacy (`strongest`), and returns:

```
strongest === 0 ? 1 : Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000)
```

- Multiple active releases do not stack: the strongest wins.
- The floor is `MIN_SUPPRESSION = 0.4` (`beneficials.ts:63`), applied with
  `Math.max` (an efficacy ceiling on suppression, not a minimum damage floor).
- For `lady_beetle` (0.35), `1 - 0.35 = 0.65`, above the 0.4 floor.

`cropRelevantBeneficialSuppression` (line 464) applies the same function over
the crop's relevant guilds (or the narrowed active guilds), so expiry of the
last active release returns exactly `1`.

## Persistence across ticks and year boundary

- **Within a tick**: `runTick` (`src/farmbench/engine/tick.ts:83`) runs the
  canonical system list and then `assertStateInvariants`; no tick system
  rewrites `field.beneficials`, so the list is carried intact across phases.
- **Across a day**: state persists in `FarmState`; the active predicate is
  pure over `clock`, so `daysRemaining` decreases by one per day.
- **Across a year**: the clock rollover (`clock.ts#advancePhase`, line 140)
  increments `yearIndex` and resets `day` to 1; the previous-year release is
  immediately inactive (winter kill). The six-release cap counts active
  records only (`beneficialCapSummary`, line 265), so a new season is not
  blocked by last season's six.
- **Snapshot round-trip**: `enforceStatementInvariants` at the dispatcher
  commit, tick, snapshot storage, manifest read and `verify-run` all reference
  `assertStateInvariants`; the beneficial field is validated there
  (`invariants-extra.ts:537`).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| 30-day window from `releasedDay` through `untilDay` | `source-verified` | `beneficials.ts#releaseBeneficials` (line 185) + `isActiveBeneficialRelease` (line 75) |
| Expiry is deterministic / clock-driven | `source-verified` | `isActiveBeneficialRelease`; `clock.ts#advancePhase` |
| Strongest active release wins, floor 0.4 | `source-verified` | `beneficials.ts#beneficialSuppression` (line 489); `MIN_SUPPRESSION` (line 63) |
| No stacking of multiple releases | `source-verified` | `strongest = Math.max(...)` in `beneficialSuppression` |
| List persists across ticks | `source-verified` | `tick.ts#runTick` (line 83) does not mutate it; state carries through |
| List survives year boundary as inactive | `source-verified` | `yearIndex` equality in `isActiveBeneficialRelease`; `clock.ts:140` |
| Invariant accepts valid list and rejects cap/duplicate/date abuse | `source-verified` | `invariants-extra.ts:537-560` |
| Cap test and unique-id test | `committed-artifact` | `tests/unit/biofixes-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` (write); `scout_field` / `get_observation` (read) |
| Exact schema | stage-2 release schema; reads take `fieldId`/`field_id` |
| Registration / availability | as stage 2; reads phase `*` |
| Handler | `field-work.ts#fieldWorkToolEntries`; predicate in `beneficials.ts#isActiveBeneficialRelease` |
| Engine mutation | release stores `untilDay = min(365, day + 29)`; expiry is lazy (no tick rewrite) |
| Scheduler / Night caller | `tick.ts#runTick` (line 83) advances the clock and runs `assertStateInvariants`; no beneficial-specific night pass |
| Persisted state / invariants | `field.beneficials`; active-cap, unique-id and date checks in `invariants-extra.ts:537` |
| Observation / alert | `activeBeneficialReleaseView` (daysRemaining); `beneficialExpiryAlerts` at ≤3 days |
| Ledger / NAV settlement | no re-posting on expiry; ledger remains as posted at release |
| Evidence class | `source-verified` |

## Open finding

**L-01 (Low)** — year-boundary truncation is invisible in the release
response and is not pro-rated. A season-end release pays the full per-acre
band for a shorter suppression window. Fix and regression scenarios are in
`findings-and-fixes.md`.

