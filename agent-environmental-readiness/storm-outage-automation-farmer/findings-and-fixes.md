# Findings and fixes — storm-outage automation farmer

Severity-ranked findings from a source-verified audit of the storm-continuity operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and the committed artifacts. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files for every available runtime; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Storms never cause outages: the only automatic grid outage is a seeded random event independent of weather; compound-disaster `power_outage` steps are inert. | 2, 5 |
| F-02 | **Critical** | `INCIDENT_PLAYBOOKS.power_outage` is never opened by a storm; its $12k/day loss and response actions never trigger from gameplay. | 5, 6, 7 |
| F-03 | **High** | Off-by-one: a 3-day outage skips only two nights, but fuel is charged on all three including the restored night. | 3, 4, 6 |
| F-04 | **High** | No generator refuel tool and a flat uncalibrated 1 L/night burn; `refuel_generator` exists only in a notice string. | 1, 3, 6, 7 |
| F-05 | Medium-High | Grid/fuel/rules absent from the compact observation; no read tool returns standing rules; no storm briefing. | 1, 4 |
| F-06 | Medium | `power_unavailable` rejection in diversified enterprises names `report_grid_outage` as its enabling tool (cannot restore power). | 1, 4 |
| F-07 | **Critical** | `COMPOUND_DISASTER_CAMPAIGNS` steps have no production caller and no tool; campaigns never become grid state. | 2, 5 |
| F-08 | **Critical** | No fixed seed is profitable and no scoring bucket rewards continuity or punishes an unhandled outage; no storm driver. | 7 |
| F-09 | Info (works) | Power seam, generator purchase/wear/service, `powerAvailable` gating, `runNightAutomations` skips, incident settlement, phase clock, dual-basis scoring. | all |

---

## F-01 — Critical — storms never cause grid outages

- **Evidence:** `reportGridOutage` has exactly one production caller — `events.ts:266` inside `createEventSystem`'s Night wrapper (`src/farmbench/engine/events.ts:249-287`). The outage day is `uniform(seed,'events',yearIndex,'grid-outage-day',0)*365` (`:257-261`) and the roll is `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`:23`), both independent of weather, wind, hail, derecho, or flood. No storm event path touches `power-system.ts`. `[[lat.md/weather#Climate regimes]]` describes compound-disaster campaigns as multi-hazard crises, but no weather function reports an outage.
- **Effect:** the persona's premise — storm-driven grid outages — is false in the simulation. Outages happen on a random night with no storm, and real storms leave power untouched. Continuity skill cannot be exercised against a storm.
- **Fix:** in the event/weather tick, when an active storm/derecho/hail event of sufficient severity is detected, call `reportGridOutage(state, boundedDays)` and persist the causal `eventId` on the power seam (add an optional `cause` field to `PowerState`, `power-system.ts:10-16`). Keep the seeded random event as a background baseline but label it `cause:'unspecified'`. Add a seeded assertion that a storm day flips `gridUp` false and that a no-storm control day does not.

## F-02 — Critical — `power_outage` incident playbook never opens from a storm

- **Evidence:** `INCIDENT_PLAYBOOKS.power_outage` (`src/farmbench/engine/emergency-response.ts:63-79`) defines `lossPerDayCents: 12_000`, `deadlineDays: 1`, and actions `start_generator` / `check_cold_chain`. `openIncident` (`:135-178`) is called only by the `open_incident` tool (`src/farmbench/tools/registry/emergency-response.ts:35`). Neither `events.ts:266` nor any weather function opens it. `advanceIncidentsNight` (`:255-305`) is correctly wired into the always-run Night pass (`src/farmbench/engine/labor-system.ts:546`), but has nothing to charge.
- **Effect:** the only mechanic that could punish an unhandled outage is never triggered. Following the playbook manually *creates* a $12k/day liability instead of responding to one.
- **Fix:** open `power_outage` automatically when a storm-induced outage is reported (F-01) and on `report_grid_outage` when a real storm cause is present; keep `open_incident` for manual drill. Add `respond_to_incident('start_generator')` → `installGenerator` wiring (`power-system.ts:103-122`) so the playbook action actually restores backup power, and close the incident on grid restoration (`advanceIncidentsNight`, `:255-305`).

## F-03 — High — outage off-by-one and phantom fuel charge

- **Evidence:** `runNightAutomations` calls `advancePowerNight` *before* evaluating rules (`src/farmbench/engine/automation.ts:67-70`). `advancePowerNight` sets `gridUp = remaining === 0` (`src/farmbench/engine/power-system.ts:93`) and computes `carrying = !power.gridUp && generatorUsable(state)` from the pre-advance state (`:89`), debiting 1 L (`:94`). For a 3-day report, rule evaluation sees remaining 2 (skip), 1 (skip), 0 (grid up → rules execute).
- **Effect:** `outageDaysRemaining: 3` produces only two `power_unavailable` skips; fuel is consumed on the third (restored) night. Duration, skips and fuel are mutually inconsistent.
- **Fix:** evaluate rules against the *current* power state, then advance the outage at the end of the Night pass (or decrement but keep `gridUp:false` until the final skipped night completes); compute `carrying` from the post-advance state. Add a regression test on a crafted 3-day outage asserting exactly three skips and three (or documented idle) litres, and that `powerAvailable` is false on all three nights.

## F-04 — High — generator fuel cannot be replenished; burn is uncalibrated

- **Evidence:** `refuel_generator` appears only in a notice string (`src/farmbench/engine/events.ts:282`); `observe.ts:1902` names enabling tool `refuel`, the machine-fuel action. The only positive write to `generatorFuelL` is `installGenerator` (`src/farmbench/engine/power-system.ts:103-122`), reachable solely through `buyAutomationAsset` (`src/farmbench/engine/automation-assets.ts:262-273`). `advancePowerNight` burns a flat 1 L/night (`power-system.ts:94`) while `AUTOMATION_ASSET_PROFILES.powerKw` bands (`automation-assets.ts:53-157`) go unused. Reserve is 200 L (`:136`).
- **Effect:** a 200 L reserve lasts 200 outage-nights against a 3-day/25%-annual event, so scarcity never binds in a 365-day run. Once fuel reaches 0 there is no priced way to restore it; the agent is told to use nonexistent tools.
- **Fix:** add `refuel_generator` (operations domain, phase `M/A/E`) backed by a bounded, priced `refuelGenerator(state, litres)` that credits `generatorFuelL` and posts cash; update `events.ts:282` and the `observe.ts:1902` `enablingTool`. Make the burn load-based from `powerKw`, and add a low-fuel/`generator_condition` alert.

## F-05 — Medium-High — orientation blind spots for power and automation

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444`) has no power/fuel field; only two deadlines are derived (`:1883-1909`). `get_automation_status` returns `assets` and `profiles` but not `state.automation.rules` (`src/farmbench/tools/registry/operations.ts:669-682`). `buildObservation` has no power-skip alert. No tool exposes `COMPOUND_DISASTER_CAMPAIGNS`.
- **Effect:** the agent must call `get_power_status` explicitly to see grid/fuel, cannot read back standing rules, and gets no storm-outage watch — weak footing for a continuity strategy.
- **Fix:** add `power` and `automation.rules` to `Observation`, add `rules` to `get_automation_status` data, and publish `storm_outage_watch` / `power_skip` alerts with concrete `enablingTool` values.

## F-06 — Medium — misleading enabling tool on power rejection

- **Evidence:** `src/farmbench/engine/diversified-enterprises.ts:563-571` returns `PRECONDITION_FAILED` with `reason:'power_unavailable'` and `enablingTool:'report_grid_outage'`.
- **Effect:** the agent is told to report an outage to fix a power-blocked action; reporting an outage only removes power further.
- **Fix:** change `enablingTool` to the actual remedy (`buy_automation` with a `generator_auto_transfer` asset, plus the new `refuel_generator`), matching the guidance in `automation.ts:146`.

## F-07 — Critical — compound-disaster campaign steps are dead data

- **Evidence:** caller traces show `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters` are referenced only within `src/farmbench/engine/weather.ts:1002,1067,1080,1100,1104,1108`. No tick system consumes active steps and no tool registers a campaign (`src/farmbench/tools/**` has no campaign tool). The `power_outage` steps (`weather.ts:1017-1022,1056-1061`) carry `durationDays` and `severity` that nothing maps to `reportGridOutage`'s `days` argument.
- **Effect:** a `derecho_recovery` or `wet_spring_chain` campaign produces no grid-down nights, no skip, and no incident — the "compound disaster" lens has no power consequence.
- **Fix:** add a campaign tick system that starts a seeded campaign, calls `activeCompoundDisasters`, and on each active `power_outage` step calls `reportGridOutage(state, Math.min(MAX_OUTAGE_DAYS, Math.ceil(step.durationDays)))` once; expose a `get_compound_disaster_status` read tool and a `start_compound_disaster` action; add an integration test.

## F-08 — Critical — no profitable seed and no continuity score signal

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`. `scoring.ts` has no `outage`/`power`/`grid` term; its only automation bucket is residual capital (`scoring.ts:129-139,210-298`). No `storm_outage_continuity` driver exists (`README.md:5,44-45`).
- **Effect:** an unhandled storm costs nothing and a handled storm earns nothing beyond generator residual value. No published seed can show a continuity edge.
- **Fix:** add an `outageContinuity` bucket in `scoreFarmRun` crediting powered-through nights and charging unhandled skips (or wire F-02's loss); add a fixed-seed continuity driver with a control arm; address the shared fixed-cost/yield calibration and profitability-floor gap documented in `[[lat.md/agent-readiness#Agent readiness audits]]`.

## F-09 — Info — verified working (no fix required)

- `get_power_status` / `report_grid_outage` tools and fallback schemas (`operations.ts:688-729`; `input-schema-fallbacks.json`).
- `powerAvailable`, `generatorUsable`, `reportGridOutage`, `advancePowerNight`, `installGenerator` real state mutation and bounds (`power-system.ts:26,28-122`).
- Generator purchase, wear, service and ledger posting (`automation-assets.ts:133-145,206-273,281-304,338-372`).
- `runNightAutomations` power gating on all paths and scheduler Night wiring (`automation.ts:59-281`; `scheduler/index.ts:986-1009`).
- Real power consequences outside automation: vaccine fridge excursions (`herd-work.ts:331-349`), powered security skip (`farm-security.ts:363`), diversified energy rejection (`diversified-enterprises.ts:563-571`).
- Incident settlement and Night loss posting (`emergency-response.ts:135-305`; `labor-system.ts:546`).
- Seeded automatic outage with bounded days and notice (`events.ts:23-26,249-287`).
- 1460-tick four-phase clock and canonical system order (`calendar.ts:6,8`; `tick.ts:18-35`); dual-basis scoring with automation capital (`scoring.ts:129-139,210-298`).

## Recommended fix order

1. **F-01, F-07** — connect storms/campaigns to `reportGridOutage`; without a causal storm link the persona cannot practice its strategy.
2. **F-02** — auto-open the `power_outage` incident and converge the `start_generator` playbook action with `installGenerator`, so an unhandled storm has a real cost.
3. **F-03** — fix the one-night-off skip/fuel inconsistency; this is a small, high-confidence correctness fix.
4. **F-04** — add priced generator refuel and a load-based burn so continuity has a real economic decision.
5. **F-05, F-06** — expose grid/fuel/rules/skips in observation and correct the misleading enabling tool.
6. **F-08** — add continuity scoring and a fixed-seed driver/control, then address the shared profitability-floor calibration gap.
