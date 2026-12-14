# Storm outage automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/44-storm-outage-automation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Power & outage panel with fuel gauge, backup flags and an outage-risk band exists on the Equipment desk, and the engine runs a bounded outage with real fuel burn and rule skipping, but the grid state, outage day count, reserve hours, critical-load list, skipped-rule reasons, night ledger and recovery receipt are not shown, and neither the outage report nor generator refuel is a guided action.

## What the prompt asks for

- One power card: grid up or down, the cause, the outage day count against its maximum, generator kW against load, fuel in litres and reserve hours.
- An honest outage report bounded by the engine maximum, with no silent extension from reporting again.
- Fuel that means something: the generator burns fuel each night and keeps the critical load on.
- Automation that yields safely: standing rules skip when the grid is down and say why.
- Compound storms: a campaign adds real outage steps, not a notice.
- A clean recovery: power returns, rules resume in order, every litre accounted.
- Learn continuity: the season recap shows protected value against fuel and losses.
- Guided Farm: Power panel and Night card - outage banner, generator card, load list with critical tags, automation list with state chips, night ledger, recovery receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid state, cause and outage day count | no | yes | partial | The observation carries `gridUp`, `cause`, `outageDaysRemaining` and paused automation (`src/farmbench/engine/observe-views.ts:2298-2316`), but `PowerPanel` reads only machines and records, not that projection (`src/_astro/src/components/game/power-panel.tsx:112-133`); Manual gets it from `get_power_status` (`src/farmbench/tools/registry/operations.ts:882-940`) |
| Generator kW against load, fuel, reserve hours | partial | yes | partial | Fuel and kW appear in the Power panel (`power-panel.tsx:160-189`); reserve hours exist in the engine (`src/farmbench/engine/power-system.ts:177-183`) and `get_power_status`, but are not rendered |
| Bounded outage report, no silent extension | no | yes | partial | `report_grid_outage` caps at `MAX_OUTAGE_DAYS` and refuses a second report without extend (`power-system.ts:115, 248-320`; `operations.ts:834-865`); the tool is absent from the guided catalog (`src/_astro/src/game/action-catalog.ts`) |
| Fuel burns and carries critical load | partial | yes | partial | `advancePowerNight` burns litres and posts the ledger line (`power-system.ts:363-440`); the panel shows fuel but not the burn, the carried loads or the reserve |
| Refuel the generator | no | yes | partial | `refuel_generator` exists (`src/farmbench/tools/registry/infrastructure.ts:730`); it is not in the guided catalog, and the low-reserve alert is engine-side (`power-system.ts:816-833`) |
| Skipped rules with their reason | partial | yes | partial | Rule executions record `power_unavailable` (`src/farmbench/engine/automation.ts:700-745, 777-800`), and the night log persists (`automation.ts:804-820`); the Equipment desk shows controllers and a rule drawer from record fields only (`src/_astro/src/components/game/equipment-desk.tsx:1336-1432`) |
| Compound campaign outage steps in the queue | partial | yes | partial | Campaigns emit `power_outage` steps (`src/farmbench/engine/weather-compound-disasters.ts:10, 52, 91, 125, 184`) and incidents price the outage (`src/farmbench/engine/emergency-response.ts:88-105`); the plan tray shows work orders, not campaign steps |
| Recovery receipt and litre accounting | no | partial | partial | `advancePowerNight` restores `gridUp` and posts fuel cost (`power-system.ts:400-440`); no receipt surface exists |
| Season recap continuity | no | no | no | `buildSeasonRecap` has no power or continuity section (`src/_astro/src/game/season-recap.ts`) |
| Accessibility: icon plus text, units, reduced motion | partial | partial | partial | The Power panel uses `RiskBadge` and text (`power-panel.tsx:173-176`); the glossary has no grid, reserve, load or skip entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | partial | n/a | n/a | "No power, fuel, generator, backup or outage records reported" (`power-panel.tsx:154-157`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The power projection is not consumed.** `infrastructure.power` has grid state, cause, remaining days, reserve hours and paused assets (`observe-views.ts:2298-2316`); `PowerPanel` never reads it (`power-panel.tsx:112-133`).
- **No outage banner.** Nothing in the Guided shell announces "grid down, night 2 of a bounded 4".
- **No load list.** Critical systems (pumps, ventilation, milking, cold store) are never listed with a carried tag; the automation power draw exists only as a number (`automation-assets.ts:316-330`).
- **No night ledger.** The last night's executions persist in `lastAutomationNight` (`automation.ts:804-820`) and no surface renders them.
- **No recovery receipt.** Fuel cost is a ledger line (`power-system.ts:377-392`) with no morning reconciliation against the grid return.
- **The outage verbs are not guided.** `report_grid_outage` and `refuel_generator` are absent from `src/_astro/src/game/action-catalog.ts`; only a power-asset refuel exists in Manual.
- **Skip reasons are invisible.** The engine distinguishes "skipped" from "failed" (`automation.ts:700-745`), and the UI shows neither.
- **No continuity summary.** Nothing prices a protected night against fuel and loss (`season-recap.ts`).
- **The reserve gauge is a fuel percent, not hours.** `MetricGauge label="Fuel reserve (est.)"` (`power-panel.tsx:183-189`) mixes tank share with time, and the hint already calls it an estimate.

## Proposed UX

- **Outage banner** at the top of the Equipment desk and Night card when the grid is down: state icon, cause in plain words, `night 2 of 4 max`, and one line "what still has power".
- **Generator card:** kW against current load, fuel in litres, `reserve 9.6 h at this load` labelled an estimate, and a refuel button that previews litres, cost and new reserve.
- **Load list:** each critical system with a `critical` tag and a carried or dropped state, so the player sees that the milking parlour shares the wire with the lights.
- **Automation list:** one row per rule with a state chip - running, skipped, paused - and the reason in plain words ("skipped: no grid power"), linking to the power card.
- **Night ledger:** a per-night table of fuel burned, tasks completed and tasks skipped, each row linking to the affected entity.
- **Recovery receipt:** grid return time, fuel used, rules resumed in order, and anything lost.
- **Outage report dialog:** the days input capped at the engine maximum, a preview of the bounded window, and the refusal text when an outage is already active.
- **Empty state:** "The grid is up and every rule is running. The generator is on standby with its reserve shown."
- **Primary flow:** notice the banner -> read loads and reserve -> refuel or wait -> morning ledger -> resume rules -> receipt.

## Data and server needs

- Render the existing `infrastructure.power` projection in `PowerPanel` (`src/farmbench/engine/observe-views.ts:2298-2316`); the protocol already carries the desk as `unknown` (`src/_elysia/app/src/protocol.ts` `DeskViews.infrastructure`).
- Add `report_grid_outage` and `refuel_generator` to the guided catalog with previews (`src/farmbench/tools/registry/operations.ts:834-865`; `src/farmbench/tools/registry/infrastructure.ts:730`).
- Expose `lastAutomationNight` executions with rule id, kind, applied flag and reason in the typed turn context (`src/farmbench/engine/automation.ts:57-70, 804-820`).
- Expose the recovery receipt: grid return day, litres burned and cost posted by `advancePowerNight` (`src/farmbench/engine/power-system.ts:363-440`).
- Publish the reserve-hours figure (`generatorReserveHoursForState`, `power-system.ts:177-183`) with the load it assumes.
- A season continuity summary needs protected-value and loss accounting that the engine does not keep; that is engine work.

## Accessibility

- Keyboard path: banner -> generator -> automation list -> night ledger, with the refuel dialog trapping focus and Escape returning to the generator.
- The outage state is icon, text and pattern, never a red banner alone; no flashing during a storm.
- Fuel is litres and reserve is hours, each labelled; estimates are tagged and styled differently from posted fuel.
- Reduced motion: the reserve gauge steps between values instead of animating a drain.
- Plain copy explains `grid`, `reserve`, `load` and `skip` on first use; add them to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** some farm systems need electricity, and a generator burns fuel to make it.
- **Likely misconception:** "An outage only means the lights" - the load list exists to show that pumps, ventilation, milking and the cold store are on the same wire.
- **First success:** surviving one night with the critical loads carried and the ledger explaining the fuel.
- **Teaching order:** grid state -> load list -> generator -> fuel and reserve -> automation skip -> recovery.
- **Safe practice:** a practice outage on a short night, with the reserve shown and the rules resumable.

## Usability risks

- **Trust risk: the reserve is assumed infinite** - prevention: hours at the current load always on the generator card; recovery: refuel is one action away.
- **Reporting an outage again is thought to help** - prevention: the banner says the outage is already bounded and shows remaining days; recovery: the day count never moves backwards.
- **A paused rule is blamed on a bug** - prevention: the state chip says "skipped: no grid power"; recovery: the rule card links to the power panel.
- **Fuel litres and reserve hours are confused** - prevention: both labelled with unit and relationship; recovery: the night ledger shows litres burned against hours carried.

## Emotional experience and pacing

- **Before:** quiet confidence in the system and the generator.
- **During:** alertness as the reserve drains and rules drop away one by one.
- **After:** relief when the grid returns with the critical loads intact, or urgency when something was lost.
- **Peak and ending:** the peak is dawn with the cold store still running; the ending is the recovery receipt. Remove vague dread - every night has a ledger.

## Juice and feedback moments

- **The grid drops** (level 2): the banner turns to outage with cause and day count, and the generator card wakes; reduced motion: static state change; sound: one low tone, opt-in.
- **The generator carries the night** (level 2): the reserve gauge steps down calmly and each carried load keeps its check; reduced motion: static values; sound: a quiet hum, opt-in.
- **Power returns** (level 3): the banner clears, rules resume in order and the reserve settles; reduced motion: final states; sound: one soft click, opt-in.

## Open questions

- Should outages be random, seasonal or story-driven, and how much warning should the player get?
- How much electrical detail is fun before the load list becomes a spreadsheet?
- Can the player choose which loads are critical, or is that an engine policy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The power card shows grid state, generator kW, fuel in litres and reserve hours.
- [ ] An outage is bounded, and reporting again during it does not extend it.
- [ ] A skipped automation names the outage as its reason.
- [ ] Recovery accounts for every litre and resumes the rules in order.
- [ ] A compound campaign outage step is visible in the queue.

## Core dependencies (out of scope)

- The outage model, its maximum length, fuel burn, generator capacity and power availability are engine-owned (`src/farmbench/engine/power-system.ts:89-440`); the UI displays them.
- Automation execution and skip behaviour are engine rules (`src/farmbench/engine/automation.ts:700-820`); the UI explains them and never claims a rule ran when it did not.
- Compound-disaster campaigns and incident playbooks are engine content (`src/farmbench/engine/weather-compound-disasters.ts`; `src/farmbench/engine/emergency-response.ts`); the UI shows the steps the campaign actually produces.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The power projection is not consumed.** `infrastructure.power` has grid state, cause, remaining days, reserve hours and paused assets (`observe-views.ts:2298-2316`); `PowerPanel` never reads it (`power-panel.tsx:112-133`).
  - **No outage banner.** Nothing in the Guided shell announces "grid down, night 2 of a bounded 4".
  - **No load list.** Critical systems (pumps, ventilation, milking, cold store) are never listed with a carried tag; the automation power draw exists only as a number (`automation-assets.ts:316-330`).
  - **No night ledger.** The last night's executions persist in `lastAutomationNight` (`automation.ts:804-820`) and no surface renders them.
  - **No recovery receipt.** Fuel cost is a ledger line (`power-system.ts:377-392`) with no morning reconciliation against the grid return.
  - **The outage verbs are not guided.** `report_grid_outage` and `refuel_generator` are absent from `src/_astro/src/game/action-catalog.ts`; only a power-asset refuel exists in Manual.
  - **Skip reasons are invisible.** The engine distinguishes "skipped" from "failed" (`automation.ts:700-745`), and the UI shows neither.
  - **No continuity summary.** Nothing prices a protected night against fuel and loss (`season-recap.ts`).
  - **The reserve gauge is a fuel percent, not hours.** `MetricGauge label="Fuel reserve (est.)"` (`power-panel.tsx:183-189`) mixes tank share with time, and the hint already calls it an estimate.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
