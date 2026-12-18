# Stage 3 - Best and worst time to hire: lag windows and scouting

**Stage verdict: Partially functional.** The 3-day lag is enforced, but the
reply is only created in the arrival day's Night pass (first readable day is
arrival + 1), and the reply content ignores crop stage and symptoms entirely,
so "too early" and "too late" cannot change the diagnosis - only whether the
hold lands inside a spray window.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())` (no crop stand
on day 1), horizon 365 days / 1,460 ticks, crop year March 1 to end February.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Lag enforced | `requestConsultation` lines 478-481 sets `arrival = addInfoDays({year,day}, lagDays)`; `advanceConsultationNight` lines 605-611 resolves only when `now >= arrival absolute day` | SV | Pass |
| Lag visible before commit | alert carries `arrivalDay`/`arrivalYearIndex` (`consultationAlerts` 1432-1449); status carries them (253-275) | SV | Pass |
| Reply readable on the stated reply day | reply resolves in the Night pass of the arrival day (`finance-system.ts` 184; Night is the last phase, `clock.ts` 20-49, 100-131) - the interactive agent can only read it the next morning | SV | Fail (AGR-AUD-05) |
| Horizon boundary | lines 482-494 reject when `arrival.yearIndex > clock.yearIndex`, before any charge | SV | Pass for a one-year run; AGR-AUD-13 for multi-year |
| Observations show crop stage before commit | field observation carries `stage` (`observe-views.ts` 723-725); `get_field_status` is the read | SV | Pass |
| Observations show the next action point | consult alert names the enabling tool (pending: `manage_consultation action=status`; resolved: stage 11 map) | SV | Pass |
| Best time = early symptom detection before an application decision | The lag can be absorbed inside a scouting/spray window, but the reply has no symptom input (AGR-AUD-01), so early detection buys nothing informational | SV | Fail in substance |
| Too early = no symptoms to diagnose, wasted fee | The engine allows a crop consult with no crop stand at all; the reply distribution is unchanged | SV | Fail in substance |
| Too late = past treatment window / PHI-REI | `spray_field` still applies PHI/REI/plant-back/buffer blocks in `createSprayWorkOrder` (`registry-work-orders.ts` 1952-2252); the consult only adds a hold | SV | Pass (the gates remain) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=request` (or alias) with `specialistId:'agronomist'`, `topic:'crop'` | SV |
| Exact schema | `action/verb`, `specialistId/specialist_id`, `topic/subject`, `brief/question` alternatives (lines 87-162) | SV |
| Registration/availability | `M/A/E` phase only; the Night phase is non-interactive (`clock.ts` 42-48; dispatcher rejects mutations at Night, `dispatcher.ts` 1242-1262) | SV |
| Handler | `manage_consultation` case `request` 174-210 | SV |
| Engine mutation | `requestConsultation` stores `arrivalYearIndex/arrivalDay`, `briefQuality`, `expiresYearIndex/expiresDay` (507-522) | SV |
| Scheduler/Night caller | `advanceConsultationNight` at Night of the arrival day | SV |
| Persisted state | record survives ticks and years; `consultationIsFresh` uses absolute day (1207-1224) | SV |
| Observation/alert | pending alert with reply day and brief quality; ready alert after resolution | SV |
| Ledger/NAV | fee at booking only | SV |

## Timing analysis on the fixed scenario

The crop year opens on March 1 with no crop stand. A consult booked on day 1
would be answered with the same suggestion distribution as one booked in July
over a real outbreak, because the draw is addressed only by day and request id.
Concretely, for a long brief (`briefQuality` clamped to 1):

- `skill = 0.86 * 1 = 0.86`, `confidence = 0.86 - 0.12 + (draw - 0.5) * 0.2`,
  i.e. 0.64 to 0.84 - always at or above 0.6.
- The suggestion is drawn from `[treat, change_plan, investigate, no_action]`
  with `actionDraw = draw - 0.12`; `treat`/`change_plan` are then rewritten to
  `seek_second_opinion`. So `P(seek_second_opinion) = P(draw < 0.62) = 0.62`,
  `P(investigate) = 0.25`, `P(no_action) = 0.13`.

For a 12-19 character brief (`briefQuality` about 0.66-0.70), confidence can
never reach 0.6, so every reply is `seek_second_opinion` - a guaranteed hold
for the full 90-day advice life unless cleared.

Practical best time is therefore "only if you intend to obey a hold and have a
fresh scouting read": booking after a spray decision but before the spray
window closes. Worst time is any day where the arrival Night falls after the
treatment window, after a PHI boundary, or in the last three run days (day 363
onward), where booking is rejected before charge.

## Findings touching this stage

- **AGR-AUD-01 (High)** - reply content ignores crop stage and scouting.
- **AGR-AUD-05 (Medium)** - reply is readable one calendar day after the
  published reply day.
- **AGR-AUD-13 (Low)** - cross-year arrival rejection is absolute-year, not
  horizon-based.

## Not re-probed

No fixed-seed run was executed. The suggestion distribution above is exact
source arithmetic over a uniform draw, not a measured frequency.
