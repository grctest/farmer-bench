# Compound-disaster campaign farmer - agentic readiness audit

Fresh source-only audit of the scheduled compound-disaster campaign system against current
`src/farmbench`, for prompt `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`.

**Verdict: PASS WITH RESIDUALS.** The campaign machinery is real: five shipped campaigns including
`wind_hail_flood_replant`, a persisted schedule, Night-fired steps that create events and
auto-open playbook incidents, a count-based compound loss factor stamped on overlapping events,
and consumable playbook actions with priced asset effects. The residuals are that no campaign is
armed on a standard seeded year unless the agent pays a 250,000c retainer (or a run config selects
one), arming a past or over-horizon schedule is accepted, and the compound factor is read from the
first active event rather than the maximum.

Runtime behavior was **not re-probed**: no app, dispatcher probe, test suite or model provider was
run. Claims are **source-verified** (`file#symbol`, with line numbers) or **committed-artifact**
(`docs/reference/scripted-year-baseline.json`).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Event reads and campaign read exist; no campaign by default |
| 2. Schedule | [02-schedule.md](02-schedule.md) | Campaign definitions ship; arming accepts past/over-horizon starts |
| 3. Stage progression | [03-stage-progression.md](03-stage-progression.md) | Night-fired steps create events; elapsed steps are skipped |
| 4. Compounding | [04-compounding.md](04-compounding.md) | Count-based factor is real; readers take the first, not the max |
| 5. Playbooks | [05-playbooks.md](05-playbooks.md) | Incidents auto-open; actions charge and mutate assets |
| 6. Replant squeeze | [06-replant-squeeze.md](06-replant-squeeze.md) | Time-bounded, priced replant; dead alias and loose targeting |
| 7. Profit | [07-profit.md](07-profit.md) | Losses and costs are real; reference lens is a machinery proxy |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 2 |

Top items: arming a campaign with a past start day charges the retainer and silently skips elapsed
steps (F-01); no campaign is scheduled by default (F-02); authored step severity is stored but not
priced (F-03); compound-factor readers take the first active event instead of the maximum (F-04);
a late-armed schedule can run past day 365 (F-05); the reference lens is a machinery-condition
proxy that never runs a campaign (F-08).

## What changed since the matching audit

The prompt notes say M5/M6 are resolved via band interpolation and de-duplicated hazard counting,
and M2 replant pricing has named constants. What reproduces: `eventMagnitude` now interpolates a
supplied `rawSeverity` (`src/farmbench/engine/events-breadth.ts:76-93`), `activeHazardCount`
de-duplicates campaign steps (`src/farmbench/engine/events.ts:1404-1432`), and
`REPLANT_SEED_UNITS`/`REPLANT_YIELD_FACTOR` are named constants
(`src/farmbench/engine/emergency-response.ts:168-170`). What does not: the loss caller still never
passes `rawSeverity` (F-03), and the compound-factor readers still take the first active event
(F-04).

The prompt's remaining caveat - "the wind->hail->flood->replant campaign still does not ship and
`applyReplantFieldCompletion` has no caller" - splits: the campaign definition **does** ship
(`src/farmbench/engine/weather-compound-disasters.ts:132-163`), but it is not armed by default
(F-02), and `applyReplantFieldCompletion` is reachable only through the caller-less
`replantFieldWorkOrderAlias` (F-06).

F-01..F-07 keep their ids (the issue registry references them); F-08 is new.
