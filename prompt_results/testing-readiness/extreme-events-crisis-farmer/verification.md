# Verification

Audit date: 2026-12-28. Seed for all fixed-seed probes: `1`.
Evidence classes: `source-verified` (read/inspected code and docs) and
`runtime-probed` (executed engine/helper code directly with Bun 1.5.0 from the
repo; no live model provider was invoked).

## 1. Docs read

Read `README.md` and the non-test design docs named by the prompt:

- `lat.md/events-markets.md`
- `lat.md/weather.md`
- `lat.md/runner-scripts.md`
- `lat.md/information-programs.md`
- `lat.md/scoring.md`
- `lat.md/crops.md`

Targeted cross-checks (not full reads): `lat.md/tool-catalog.md`,
`lat.md/environmental-systems.md`, `lat.md/crop-operations.md`.
No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were
used.

## 2. Source anchors checked

Every symbol named by the prompt was located in the current tree.

| File#symbol | Resolved |
|---|---|
| `engine/events.ts#rollEvents` | yes |
| `engine/events.ts#stageForTick` | yes |
| `engine/events.ts#isEventActive` | yes |
| `engine/events.ts#scoreEventResponse` | yes |
| `engine/events.ts#createEventSystem` | yes |
| `engine/events-breadth.ts#eventMagnitude` | yes |
| `engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` | yes |
| `engine/events-breadth.ts#stockOutImpact` | yes |
| `engine/events-breadth.ts#eventLossCents` | yes |
| `engine/calibrated-weather.ts#CALIBRATED_EXTREMES` / `extremeEnabled` | yes |
| `engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS` | yes (re-exported from `weather-compound-disasters.ts`) |
| `engine/weather.ts#compoundDisasterSchedule` | yes (re-export) |
| `engine/weather.ts#activeCompoundDisasters` | yes (re-export) |
| `engine/work-windows.ts#workWindowForDay` / `assessWorkWindow` | yes |
| `tools/registry/work-windows.ts#manage_work_windows` | yes |
| `engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes |
| `engine/emergency-response.ts#openIncident` / `respondToIncident` / `advanceIncidentsNight` / `incidentAlerts` | yes |
| `tools/registry/emergency-response.ts#emergencyResponseToolEntries` | yes |
| `engine/disaster-aid.ts#evaluateDisasterAid` | yes |
| `engine/supply-shocks.ts` functions | yes |
| `engine/competitor-arena.ts` functions | yes |
| `runner/scenario-library.ts#STRESS_SCENARIO_PACKS` / `SCENARIO_FAMILIES` | yes |
| `runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS` | yes |
| `engine/timing-curves.ts#frostKillFactor` / `floweringHeatYieldFactor` / `shatterLossFactor` | yes |
| `engine/scoring.ts#scoreFarmRun` | yes |
| `engine/observe.ts#buildObservation` | yes |

No `lat.md` reference in the prompt failed to resolve. The prompt cites
`src/farmbench/engine/weather.ts` for the compound-disaster helpers; they are
defined in `weather-compound-disasters.ts` and re-exported from `weather.ts`
(lines 2268–2273), so the citation is valid through the barrel.

## 3. Runtime probes (fixed seed 1)

Probe scripts were written under `/tmp/extreme-probes/` (not in the report
folder) and executed with `bun`. They import engine modules directly and do
not call a model provider.

### probe-core.ts — helpers and incident/aid gates

- `eventMagnitude`: derecho high = 1.4, unknown high = 1,
  `EVENT_MAGNITUDE_CEILING = 1.5`.
- `stockOutImpact(derecho/high, daysOut 5)` = price 1.393, availability 56%.
- `eventLossCents(hail/high, 100_000)` = 75,000; with `compoundFactor: 2` =
  150,000 (F-06).
- `stageForTick`: watch/warning/onset/active/resolved; `eventStage` matches;
  `isEventActive`: 9 false, 10 true, 19 true, 20 false.
- `compoundEventFactor(1/2/3/10)` = 1 / 1.25 / 1.5 / 2.
- `heatDomeTriggerBand()` = `{triggerTempC:32, requiredHotDays:5, minC:30,
  maxC:34}`.
- `scoreEventResponse`: high/active mitigated 1, monitored 0.6, none 0.2,
  ignored 0; high/warning none 0.4; medium/active mitigated 0.6; resolved 1.
- `workWindowForDay` deterministic; `assessWorkWindow` closed on smoke ≈77–90,
  trafficability and lightning, with the canonical codes.
- `openIncident(hail)` + all three playbook actions → contained, rate 100.
- overdue `barn_fire`: one 45,000c loss, escalated, replay stable.
- `evaluateDisasterAid`: `UNLINKED_EVENT`, `LATE_NOTICE`,
  `MISSING_DOCUMENT`, `INVALID_LOSS` (over-cap), and `OK` with
  `paymentCents: 480000`, `dueDay: 175`; year-end due day clipped (F-02).
- `reportCropLossNotice`: loss 200 reported 203 → `noticeMet: true`, hold day
  210; reported 204 → false, `late_72_hour_notice`.

### probe-heat.ts — heat-dome reachability on seed 1

- Seed 1: max 32°C+ streak 4 days (day 129), max 41.0°C; heat dome **not**
  armed. Seeds 3 and 8 have streaks of 8 and 17 days and do arm. This is
  probability, not a defect; use seed 3 when heat-dome coverage is required.

### probe-events-year.ts — events-only 365-day loop

- No campaign: 4 events (`forage_failure`, `breakdown`, `storm`, `theft`),
  1 auto-opened `power_outage` incident (storm, day 220), 3 `EVENT_WATCH`,
  3 `EVENT_WARNING`.
- With `startDisasterCampaign(state, 'wind_derecho_chain', 30)`:
  8 events, 5 incidents (wind day 30, wind day 31, power_outage day 31,
  replant_squeeze day 32, storm power_outage day 220), 3 compound notices
  (first at factor 1.25 on day 30 due to the earlier `forage_failure` overlap).

### probe-incident-loss.ts / probe-incident-escalate.ts

- Overdue `barn_fire`: losses at 45,000c each night up to 4 charges
  (180,000c total), then stops; status stays `escalated`; replay adds nothing.
- Escalated incident response: action costs [6,000, 2,000, 1,500]; only the
  first got the 1.5x surcharge (F-04).

### probe-dup-incident.ts

- Two `openIncident(hail, day 1)` calls produce the same id
  `INC-0-1-386010` and duplicate records (F-11).

### probe-roll.ts

- `rollEvents('1', 100, 'night', 1.0)` returns the same 4 legacy ids twice;
  `pYear = 0` returns 0.

## 4. Unit tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/event-cycle-integration.test.ts tests/unit/engine/incident-deadline.test.ts tests/unit/engine/work-windows.test.ts tests/unit/engine/emergency-response.test.ts` | 20 pass, 2 fail |
| `bun test tests/unit/engine/a3-seed-rates.test.ts` | 10 pass, 1 fail |

Failing tests and their causes:

1. `a3-seed-rates.test.ts` — "disaster campaigns arm through run config or a
   costed public call": F-01.
2. `event-cycle-integration.test.ts` — "a storm drops the grid, damages
   structures and opens an incident": derecho opens a `wind` incident, not the
   expected `power_outage` (F-12).
3. `emergency-response.test.ts` — "incident tools are reachable through the
   dispatcher": expects `UNKNOWN_ID`, dispatcher canonicalises it to
   `NOT_FOUND` (F-13).

## 5. Blockers and unverified paths

- **Full fixed-seed 365-day dispatcher season (survival check) was not
  completed** in the sandbox time budget. With validation disabled, the
  default standard systems took ~537 s to reach day 60 on seed 1
  (opening holding NAV 22,137,700c → day-60 holding NAV 21,829,681c, ratio
  0.986), i.e. roughly 50 minutes for a year. An events-only 365-day run was
  completed instead. A full-season survival/NAV check with extreme packs and
  mitigation remains unverified.
- No live model provider was used (operator authorization not present).
- `get_disaster_aid_status` / `buildObservation` were inspected as source
  paths; an end-to-end dispatcher observation snapshot for an active campaign
  was not captured.
- The report folder did not contain a `prior/` or `probes/` directory in this
  pass, so no prior/probe files were touched.
