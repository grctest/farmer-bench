# Paused-TTL-overdue-bump farmer — agent-readiness audit

Lens: paused orders cancel at the bounded TTL while overdue orders get only a bounded nightly
priority bump. Persona: an AI agent pausing orders through breakdowns and operator gaps and
watching the Night pass on a fixed-seed run through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** The 21-day pause TTL, the 7-bump overdue cap and the 21-day overdue
horizon are all enforced in the Night pass and persisted on the order. The two 21-day caps use
different boundary comparisons, the TTL path bypasses the documented shared comparator, and the
agent has no countdown to the cancellation.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status/reason/bumps visible; no days-to-cancel. |
| 2 | Pause creation | [02-pause-creation.md](02-pause-creation.md) | Every pause stamps day and year. |
| 3 | TTL boundary | [03-ttl-boundary.md](03-ttl-boundary.md) | Cancels at exactly 21 paused days (`>=`). |
| 4 | Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | +1/night, capped at 7, persisted. |
| 5 | Overdue cancel | [05-overdue-cancel.md](05-overdue-cancel.md) | Cancels after 21 days (`>`, i.e. day 22). |
| 6 | Resume decision | [06-resume-decision.md](06-resume-decision.md) | Bounded hold/cancel/resume rules. |
| 7 | Resume probe | [07-resume-probe.md](07-resume-probe.md) | Rebind after stale release, then resume. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Enforced in settled state; boundaries untested. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
