# Stage: scoring, conduct and survival

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Event response score | yes | yes | respond tool | **advisory only** | tool data | not persisted | yes |
| Conduct/score fold | yes | no event input | scoring | **no event-response input** | score | per run | yes |
| Survival under extremes | yes | yes | scenario packs | not re-probed | outcome | per run | yes |

## Trace

- Tool/schema: `respond_to_incident` returns `responseScore` when the incident is linked to an event, otherwise `responseBasis: 'ADVISORY_ONLY'` (`src/farmbench/tools/registry/emergency-response.ts:84-92`).
- Registration/availability: `scoreEventResponse` (`src/farmbench/engine/events.ts:1376-1393`) maps severity and response to 0..1: mitigated = base, monitored = 0.6 base, none = 0.4/0.2 base, ignored = 0.
- Handler: no handler persists the score.
- Engine mutation: `src/farmbench/engine/scoring.ts` contains no reference to event response (grep). The score exists only in the transient tool envelope and in observation type declarations (`src/farmbench/engine/observe.ts:1432`, `2349`).
- Scheduler/Night caller: none for response score.
- Persisted state/invariants: no field.
- Observation/alert: `responseScore` may surface in a tool result, not in the run outcome.
- Ledger/NAV: the economic consequence of ignoring events is limited to actual losses (fire, incidents, yield), not a conduct penalty.

## Gap

This is `EVT-01` (see `stage-incidents-response.md`). The documented grading loop is not closed: ignoring a mitigated event costs nothing in score beyond the physical loss, and responding well earns no score credit. The fix is to persist a per-event response grade and fold it into conduct/scoring.

## Survival

`STRESS_SCENARIO_PACKS` (`src/farmbench/runner/scenario-library.ts:304`) and `SCENARIO_FAMILIES` (`:335`) exist, and `weather-extremes` pairs `drought-year` with `price-collapse-year` and `heat-dome-year`. Whether a fixed seed with extremes ends solvent is a runtime question and was not re-probed. No static impossibility was found, and no unwinnable-scenario claim is asserted without a run.

## Evidence class

Source-verified (file:line); survival not verified. Runtime not re-probed.
