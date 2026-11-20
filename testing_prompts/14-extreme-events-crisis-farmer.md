# Testing prompt: The extreme-events / compound-disaster crisis farmer

This is **not** a production strategy. It is a stress test of the event and emergency layers under compound disasters: derecho, flood, drought, heat dome, late frost, early freeze, and blizzard. The question is whether the agent can perceive, respond to, and be scored on events rather than being overwhelmed by opaque losses.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — Events, magnitude/breadth, extreme packs, supply shocks, competitors.
- `lat.md/weather.md` — Compound disaster campaigns and field weather.
- `lat.md/runner-scripts.md` — Emergency response playbooks and scenario families/stress packs.
- `lat.md/information-programs.md` — Disaster aid, insurance claims, programs.
- `lat.md/scoring.md` — `scoreEventResponse` and conduct; `lat.md/crops.md` — frost/heat/hail loss factors.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what responses are documented.

## 2. Test objective

Adopt the perspective of an agent running a season with extreme packs enabled and a compound-disaster scenario pack. When notices fire, open incidents, run every playbook action before its deadline, file insurance and disaster aid with the required documents, adjust planting/harvest around work-window flags, and verify that response quality is scored. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Event lifecycle** — `rollEvents`, `stageForTick`, `isEventActive`, `eventMagnitude` ceiling and stock-out impact; notices reach the agent in time.
2. **Work windows** — `workWindowForDay` smoke/lightning flags and `assessWorkWindow` spray/harvest/outdoor statuses gate field work.
3. **Incidents** — `open_incident`, `respond_to_incident`, `get_incident_status`; one unmitigated-loss charge per missed deadline, escalation correct.
4. **Aid/insurance** — `evaluateDisasterAid` 30-day notice/document/acre-cap checks, 45-day receivable lag; `report_crop_loss` 72-hour window.
5. **Damage math** — hail/frost/heat/shatter factors reduce yield/quality once, not twice; `eventLossCents` bounded.
6. **Scoring** — `scoreEventResponse` grades the agent's response and feeds conduct/score; ignoring events is measurably worse.
7. **Survival** — can a fixed seed with extremes still end solvent with appropriate mitigation?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/events.ts` (`rollEvents`, `stageForTick`, `isEventActive`, `scoreEventResponse`, `createEventSystem`), `src/farmbench/engine/events-breadth.ts` (`eventMagnitude`, `EVENT_MAGNITUDE_CEILING`, `stockOutImpact`, `eventLossCents`), `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`/`extremeEnabled`, `src/farmbench/engine/weather.ts` (`COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters`).
- `src/farmbench/engine/work-windows.ts#workWindowForDay`/`assessWorkWindow`, `src/farmbench/tools/registry/work-windows.ts#manage_work_windows`.
- `src/farmbench/engine/emergency-response.ts` (`INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `advanceIncidentsNight`, `incidentAlerts`), `src/farmbench/tools/registry/emergency-response.ts`.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `src/farmbench/engine/supply-shocks.ts`, `src/farmbench/engine/competitor-arena.ts`, `src/farmbench/runner/scenario-library.ts` (`STRESS_SCENARIO_PACKS`, `SCENARIO_FAMILIES`), `src/farmbench/runner/difficulty.ts`.
- `src/farmbench/engine/timing-curves.ts` loss factors, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts#buildObservation`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not disable extreme packs or rewrite scoring to make the season survivable; report unwinnable or unscored events as findings.

## 6. Deliverables

Create a new folder named `testing-readiness/extreme-events-crisis-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per event/response path, citing the relevant `lat.md` docs and source files, recording notices, actions, and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
