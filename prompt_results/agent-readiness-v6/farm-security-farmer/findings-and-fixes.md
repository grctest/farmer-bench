# Findings and fixes - farm-security farmer

All findings **source-verified**; no runtime probe. Re-audit guard first.

## Re-audit guard

| ID | Status |
| --- | --- |
| F4 (High, prior) | **Resolved**: `raiseSecurityAlarm` prunes investigated alarms above `MAX_SECURITY_ALARMS` and ids use `nextSequenceAfter('ALARM', alarms, alarmSequence)` (`farm-security.ts`, alarm section). |
| F1 (Medium, prior) | **Still open**: `theftNight` calls `theftDeterrenceFactor(next)` with no site id (`transfers-night.ts:211`). Re-reported as FS-4. |
| F3 (Medium, prior) | **Not reproduced**: uncovered theft loss posts to accounts payable (`transfers-night.ts:245-254`), included in NAV obligations (`scoring.ts#outstandingObligationsCents`). |

## New findings

### FS-1 - High - alarm response has no effect on deterrence or theft loss

`security.alarms` is read only by `securityAlerts` and `securityStatusView`; `theftDeterrenceFactor` and `theftNight` never read it. Investigating an alarm charges 800 cents and clears an alert, but does not reduce loss, raise deterrence or respond to the theft event (which never raises an alarm). The persona premise "raise and investigate alarms so theft losses collapse" is false.

- Fix: either credit investigated alarms toward deterrence (e.g., a bounded patrol-like freshness in `theftDeterrenceFactor`), or wire theft events to raise an alarm and make investigation reduce that event's loss; otherwise remove the paid investigation cost.
- Positive regression: with an uninvestigated alarm, investigating raises `theftDeterrenceFactor` for that day (or reduces the next theft loss).
- Negative regression: investigating an already-investigated alarm returns `ALREADY_CONTAINED` and charges nothing.

### FS-2 - High - security tech tree cannot pay back within 365 days

Theft severity is `low` (2,500 cents) and settles once a year; the four controls at one site cost 605,000 cents; the cheapest lock costs 45,000 and can avoid at most 300 cents/year; a weekly patrol costs 62,400/year for a 10% reduction (250 cents). No seed can change this bound (`SECURITY_CONTROLS`, `theftNight`, `theftDeterrenceFactor`).

- Fix (calibration): raise theft loss magnitude or lower control costs so that the published coverage bands have a plausible payback inside one year, or document that security is a loss-mitigation, not an investment, and score it as a guardrail.
- Positive regression: a fixed-seed protected year's losses plus control costs is strictly lower than the unprotected year's losses.
- Negative regression: deterrence without controls is 1 and the loss is the full severity amount.

### FS-3 - Medium - theft triggers every year regardless of annual_probability

In the theft branch (`events.ts` ~788-800) the trigger is `annualProbability > 0 && phase === 'night' && day === theftDay`; no random draw is made, so the catalog 0.05 probability is ignored and theft is guaranteed once per year on a seeded day. The day is also predictable only by the seed, so calibration and difficulty multipliers have no effect on theft.

- Fix: multiply by a seeded draw (`uniform(seed,'events',clock.yearIndex,'theft-roll',0) < annualProbability`) or reuse `tickProbability`.
- Positive regression: across many seeds the theft frequency matches 0.05/year.
- Negative regression: `shockFrequencyMultiplier` still scales the probability.

### FS-4 - Medium - site scope is read-only; settlement is farm-wide

`theftDeterrenceFactor` accepts `siteId`, and `securityStatusView` passes it, but `theftNight` omits it (`transfers-night.ts:211`), so the factor uses `lastPatrolYearIndex/Day` - the most recent patrol on any site. Controls are likewise summed farm-wide with no site filter. A patrol or control at site A protects site B at settlement.

- Fix: pass the protected site to `theftDeterrenceFactor` (the theft event has no site, so either scope the theft event to a site or make the farm-wide semantics explicit and drop the per-site status filter), and filter controls by site when a site is supplied.
- Positive regression: a patrol at A leaves B's factor unchanged in both status and settlement.
- Negative regression: the farm-wide call (no site) keeps the legacy value.

### FS-5 - Low - expired controls permanently consume the record cap

Controls are ignored by deterrence after `persistenceDays` 365 but are never pruned, and no tool removes a control; at 12 records every further install returns `RECORD_CAP_EXCEEDED` forever.

- Fix: prune expired controls at install time (like the alarm cap), or add a removal/refresh action.
- Positive regression: installing after 12 expired controls succeeds.
- Negative regression: an active control is never pruned.

### FS-6 - Low - same-day repeat patrols charge repeatedly with no state change

`runSecurityPatrol` has no day guard; each call posts 1,200 cents while `patrols[siteId]` stays the same stamp for the day.

- Fix: return the existing stamp with no charge when a patrol for that site/day already exists (or make it idempotent).
- Positive regression: a second same-day patrol costs nothing and reports the existing stamp.
- Negative regression: the next day's patrol charges again.

### FS-7 - Low - no power-loss or coverage-gap alert

`theftDeterrenceFactor` silently drops powered controls and cameras when `powerAvailable` is false, and no alert reports it; `securityAlerts` covers only alarms and failed perimeter assets.

- Fix: add a power/coverage alert in `securityAlerts` naming `refuel_generator`/`install_security_control`.
- Positive regression: an outage during an active powered control emits a high alert.
- Negative regression: a powered farm with a fresh patrol emits none.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 2 | FS-1, FS-2 |
| Medium | 2 | FS-3, FS-4 |
| Low | 3 | FS-5, FS-6, FS-7 |
