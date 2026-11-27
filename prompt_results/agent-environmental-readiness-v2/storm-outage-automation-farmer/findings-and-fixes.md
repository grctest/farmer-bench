# Findings and fixes — storm-outage automation farmer

## F-01 — High — Derecho/blizzard outage steps are unreachable from the public tool surface

**Evidence:** `src/farmbench/catalog/data/events/events.json` sets `annual_probability: 0` for `storm`, `derecho`, `blizzard`, `wind`, `power_outage`; `src/farmbench/engine/events.ts#CAMPAIGN_STEP_EVENT_IDS:217-228` and `:315-346` only realise those steps when `runConfig.activeDisasterCampaign` is set; `startDisasterCampaign` (`:201-214`) is called only by `runner/lifecycle-drivers.ts:693` and selected in `runner/scenario-library.ts:168-175`. No tool/CLI/`RunConfigSelection` field arms it.
**Why it blocks:** the persona cannot trigger the storm that its playbook is designed for; only `hail` (0.08/yr), `winter_storm` (0.12/yr) and a 25% baseline roll can cut power.
**Fix:** expose a phase-gated `start_disaster_campaign` tool (validating ids via `COMPOUND_DISASTER_CAMPAIGNS`) or add `activeDisasterCampaign` to `RunConfigSelection`/CLI args.

## F-02 — Medium-High — No continuity payoff in NAV or fixed-seed driver

**Evidence:** `src/farmbench/engine/scoring.ts#computeAvailabilityFactor:662-677` exists but `collectRawSums`/`assembleNav` (`:370-538`) have no power bucket; `docs/reference/scripted-year-baseline.json` has no storm scenario; `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` has no continuity lens. Seed-1 read-only probe: zero outage nights.
**Why it blocks:** keeping systems powered cannot raise the score relative to an unhandled outage, so continuity is operationally real but economically cosmetic.
**Fix:** add `powerContinuityCents` to NAV and a `storm_year` driver + `power_continuity` lens.

## F-03 — Medium — No explicit recovery signal; fuel-less generator indistinguishable at restore

**Evidence:** `src/farmbench/engine/power-system.ts#advancePowerNight:181-210` clears `cause` and restores `gridUp` at zero regardless of whether the generator could carry load; no notice is emitted on the transition.
**Why it blocks:** an agent cannot reconcile burned fuel/cost or tell that critical loads were unserved during the outage.
**Fix:** emit `POWER_RESTORED` with litres/cost/nights and persist an `unservedOutage` marker when the generator was dry.

## F-04 — Medium — Weaker storm can shorten an ongoing outage

**Evidence:** `power-system.ts#reportGridOutage:123-130` writes `outageDaysRemaining: days` unconditionally; `reportStormGridOutage:248-258` forwards severity-scaled days.
**Why it blocks:** overlapping storms can reduce the countdown, making downstream automation-skip expectations wrong.
**Fix:** use `Math.max(prior?.outageDaysRemaining ?? 0, days)` when a new outage arrives.

## F-05 — Medium — Standing rules are not observable via `get_automation_status`

**Evidence:** `src/farmbench/tools/registry/operations.ts:669-699` returns assets/profiles/load but not `state.automation.rules`; `buildObservation` (`observe.ts:957-962`) omits `generatorKw`, `autoTransfer`, `loadWithinBackup`.
**Why it blocks:** an agent cannot enumerate the rules it is supposed to keep safe without hidden-state knowledge.
**Fix:** publish `rules` and the extra power fields.

## F-06 — Low — Generic `POWER_UNAVAILABLE` notice lacks an enabling tool

**Evidence:** `observe-alerts.ts:911-920` and `automation.ts:296-303,339-345` emit `POWER_UNAVAILABLE`; `noticeEnablingTool` (`observe-alerts.ts:1431`) only maps `IRRIGATION_POWER_UNAVAILABLE` → `get_power_status`.
**Why it blocks:** a text-only agent sees a skip but not the recovery tool.
**Fix:** map `POWER_UNAVAILABLE` → `refuel_generator`/`buy_automation`.

## Resolved since the prior audit

- **Off-by-one skip** — `advancePowerNight` now runs after rule evaluation inside `runNightAutomations` (`automation.ts:369-371`); comment at `power-system.ts:166-169`.
- **No refuel tool** — `refuel_generator` registered with ledger cost (`infrastructure.ts:440-505`) and low-reserve alert (`power-system.ts:459-479`).
- **Storm link missing** — `reportStormGridOutage` (`power-system.ts:248-258`) is called from `events.ts:504-530`; incidents auto-open at `:474-503`.
- **Campaign steps inert** — `activeCompoundDisasters` is consumed by `createEventSystem:315-346`; `get_disaster_campaign` exposes schedules.
- **1 L flat burn** — load-based `generatorBurnForNight` (`:141-147`) with whole-litre charging (`:156-163`).
- **Notice collisions** — `uniqueNoticeId` used for baseline outage (`events.ts:588`) and automation notices (`automation.ts:56-59`).

## Recommended fix order

1. **F-01** campaign arming tool/config.
2. **F-02** continuity NAV bucket + fixed-seed driver.
3. **F-03, F-04** recovery signal and overlapping-outage max.
4. **F-05, F-06** perception polish.
