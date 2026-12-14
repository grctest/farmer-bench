# Ventilation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-04-ventilation-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the controller appears as a generic automation record with condition, rule and kW lines in Office > Equipment, and the herd health band exists on the map, but there is no barn climate widget, no frost-tonight chip, no health-support attribution and no nightly miss explanation.

## What the prompt asks for

- Barn climate visible in one place: temperature, humidity, heat index and the frost forecast.
- The controller's effect shown as herd health support on frost nights - a real, bounded effect, not a mystery buff.
- Power dependence taught: 4 kW, and a grid outage without backup means no climate control.
- Upkeep taught: condition wear, a 120,000¢ service, and a 10% service-due alert.
- The `frost_heater` rule bound explicitly, with the unbound state visible.
- A Machinery card in Holdings, a Barn climate widget, a frost-night alert and a herd health chip.
- Purchase, bind, service, sell and manual-ventilation verbs with previews; the 40-head gate and cap enforced.
- A nightly log with ran / not-run, the health effect and the miss reason; outages leave what was missed in the log.
- The 0.75 h/day saved and 0.25 h/day still required in the crew panel.
- Honesty: support applies only when the rule and asset actually run; the UI shows the condition.
- AI cockpit visibility of the model's controller setup and its frost-night response.
- Keyboard path, text + icon status, °C/humidity/kW in tabular figures, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Controller card | partial | partial | partial | `equipment-desk.tsx:1334-1396`; `automationPlan` lines (`automation-plan.ts:193-237`) |
| Barn climate widget | no | no | no | `Hud` shows only the outdoor weather line (`farm-summary.tsx:83-89`); `WeatherCard` is not in the game screen |
| Frost-tonight chip | partial | no | no | frost arrives only as a generic alert; `SuggestionsPanel` turns it into a crop suggestion (`suggestions.ts:154-193`) |
| Herd health chip | partial | partial | no | health band on map tiles (`farm-board.tsx:265-274`); herd page health in `animals-desk.tsx:130-136` |
| Rule chip / unbound state | partial | partial | partial | `automation-plan.ts:59,201-203`; chip at `equipment-desk.tsx:1377-1381` |
| Bind `frost_heater` | partial | partial | partial | `set_automation` (`operations.ts:387-522`); read-only "rule drawer" (`equipment-desk.tsx:1405-1435`) |
| 4 kW chip | partial | partial | no | `automation-plan.ts:220-222`; `power-panel.tsx:79-110` |
| Buy with preview | partial | partial | partial | `buy_automation` returns only `costCents` (`operations.ts:691-696`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`); fee from `automation-plan.ts:281-306` |
| Sell and NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-741`) |
| Nightly log and health effect | no | no | no | `lastAutomationNight` stored at `automation.ts:57-61,814`; only `get_power_status` returns it (`operations.ts:929-930`) |
| Power card | partial | partial | partial | `power-panel.tsx:112-285`; outage report `operations.ts:831-872` |
| Crew labour saved/required | no | no | no | `workforce-panel.tsx`; `crew-plan.ts:573-585` is wage rates only |
| AI frost-night response | no | no | no | `RunDetail.tsx:607-620` lists tool names only |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No barn climate projection exists. `WeatherView` carries outdoor `tMinC`/`tMaxC`/`relativeHumidityPct` (`protocol.ts:1152-1166`), but `TurnContext` has no housing interior temperature, humidity or heat index (`protocol.ts:1191-1219`), so the widget cannot be built from current data.
- `Hud` renders weather in one muted line (`farm-summary.tsx:83-89`); there is no frost-tonight chip, no ventilation status and no herd-health link beside it.
- The health-support effect is engine-side only (`automation-effects.ts:368-400`); nothing in `_astro` reads `AUTOMATION_VENTILATION_DONE` or explains that a capped herd produces a no-op night.
- `automationPlan` has no ventilation semantics: the same condition/rule/power lines would render for a scraper, an egg collector or a camera (`automation-plan.ts:39-57,193-237`).
- The nightly miss reasons (`power_unavailable`, `no_execution_seam`, `asset_already_executed_tonight`) are persisted but never shown (`automation.ts:73-80,693-733`).
- `FarmBoard` shows a health band but no barn climate, no frost exposure and no "protected tonight" state (`farm-board.tsx:238-288`).
- `WorkforcePanel` has no automation hours line, so the 0.75 / 0.25 trade is invisible (`workforce-panel.tsx`).
- `TurnContext.alerts` is `readonly unknown[]` (`protocol.ts:1197`); frost and power alerts are rendered as free text by `summaryOf` (`office-dialog.tsx:615-627`) rather than as a structured, actionable frost card.

## Proposed UX

- **Barn climate card (Hud, beside weather):** outdoor low/high and the barn interior °C, humidity, heat index, a `Frost tonight` chip when the forecast minimum drops below the frost threshold, and a `Ventilation: running / idle / no power` status word with an icon.
- **Controller card (Office > Equipment > Automation):** condition bar with a 10% marker, `4 kW` chip, rule chip (`Frost heater` bound / `No rule - idle`), target barn or herd, "Last run: day N - health supported", and "0.75 h/day saved · 0.25 h/day still needed".
- **Frost-night alert card:** appears on the eve of a cold night: "Frost tonight (-3 °C). Herd in barn B can lose condition without heat." with two buttons - "Check controller" and "Ventilate manually".
- **Nightly log:** `Ventilation controller - ran, herd health supported (+0.5)` or `did not run - no power (check power)` or `ran - no change (herd already at 100% health)`. The outage night stays in the log with "missed" so recovery is visible.
- **Herd health chip:** the herd tile and herd page show `Health 84% · supported last night` versus `Health 84% · not supported - action needed`, linking to the controller and to manual ventilation.
- **Purchase dialog:** capital, annual upkeep, 4 kW, current head vs the 40-head minimum, cap `n/20`, and the plain sentence "On frost nights the controller keeps confined animals healthier; it does not treat them."
- **Rule drawer:** rule picker, barn/herd target picker, "what this rule does", and an `Unbound` state with "Bind rule".
- **Primary flow:** frost alert -> climate card -> buy/bind -> frost night -> nightly line plus health chip -> power outage -> miss line -> recover -> service at 10%.

## Data and server needs

- Add a `climate` block to `TurnContext.desks` or the top level: outdoor forecast min/max, barn interior temperature, humidity, heat index, frost-tonight boolean, and the source of each number (measured vs forecast).
- Add an `automation` block: assets with condition, `serviceDue`, `serviceCostCents`, `powerKw`, bound rule and target; rules with kind and target; `totalLoadKw`; `backupCapacityKw`; labour hours; paused assets; the cap and scale gate.
- Project `lastAutomationNight.executions` and the effect notes (`AUTOMATION_VENTILATION_DONE`, no-op codes at `automation.ts:113-120`) into the inbox.
- Expose the herd's last-night health support (`supported`, `healthBefore`, `healthAfter`, `reason`) so the chip is authoritative rather than inferred.
- Return preview details from `buy_automation`: capital, annual maintenance, kW, minimum and current scale, hours saved and required, effect description.
- Surface `lowReserveAlert` and grid state (`power-system.ts:829-833`, `operations.ts:901-930`) in the same power block so the outage warning is real.

## Accessibility

- Keyboard path: frost alert -> climate card -> controller card -> rule drawer -> purchase/service dialog; dialogs trap focus (`action-dialog.tsx:64`) and Escape closes (`GameScreen.tsx:607-620`).
- Temperature, humidity and status use text + icon, never colour alone; the frost chip reads "Frost tonight" in words.
- °C, %, kW and hours use tabular figures with units; the heat index is labelled as computed, not measured.
- Reduced motion disables the fan animation and any pulsing frost chip, keeping the text state.
- The nightly log is a semantic list; the climate card exposes an accessible description that combines all values.

## Player mental model and learnability

- **Prerequisites:** the student knows barns get hot and cold, animals suffer from both, and fans use power.
- **Likely misconception:** the controller is a magic comfort buff. It helps only on frost nights, only when `frost_heater` is bound, powered and serviced - the card must show all three states side by side.
- **First success:** bind `frost_heater`, survive one frost night and watch the herd health meter hold with a "supported" line.
- **Teaching order:** read the climate widget -> buy and bind -> the frost-night effect -> power -> condition and service.
- **Safe practice:** it unlocks after a heat or frost event, and manual ventilation stays available so the player can act without the machine.

## Usability risks

- **Believing the herd is protected while the controller is idle** - prevention: rule chip and power state sit beside the health effect; recovery: the nightly log states exactly why it missed.
- **Ignoring an incoming frost** - prevention: the frost-tonight chip and morning alert; recovery: manual ventilation plus a service or bind fix.
- **Overlooking service** - prevention: the 10% marker and service alert; recovery: one-click service with the fee shown.
- **Misreading the health change as treatment (trust risk)** - prevention: "+0.5 support, not a cure" copy and the herd meter shown beside it; recovery: the herd page shows the actual health and any disease state.

## Emotional experience and pacing

- **Before:** worry - a cold snap is coming and the barn is exposed.
- **During:** reassurance as the climate card and controller stay green through the night.
- **After:** relief that the herd came through, or a clear explanation if it did not.
- **Peak and ending:** the frost-night survival line is the peak; the morning health check is the ending. Remove the anxiety that the machine is doing something invisible.

## Juice and feedback moments

- **Frost-night run** (level 2): the climate card settles and the herd meter ticks up with a "health supported" line; reduced motion: instant values; sound: none.
- **Rule binding** (level 1, decision): the `Frost heater` chip locks onto the card; reduced motion: instant chip; sound: none.
- **Heat/frost alert** (level 1): the alert card appears with the forecast and a next action; reduced motion: same; sound: none.

## Open questions

- Does the climate widget teach humidity and heat index, or is one barn temperature number enough?
- Do students understand "health support" as different from treatment?
- Should a missed frost night ever cost an animal, or only health points?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, bind and service the controller from one card without opening More tools.
- [ ] The rule-bound state is visible and an unbound controller visibly does nothing.
- [ ] Power loss stops it and names the next action.
- [ ] Condition decay and the 10% service alert are visible.
- [ ] The 40-head minimum and cap are enforced with clear messages.
- [ ] The frost-night outcome appears in the log and the inbox.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- The +0.5 health effect, condition decay and power gating are engine rules (`automation-effects.ts:368-400`).
- Barn temperature, humidity and frost come from the weather and housing systems; interior climate is not yet modelled.
- Herd health and welfare are livestock engine state.
- Power and generator behavior come from the power system.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - nightly log
  - rule-bound state
- **Still open** (this report's own Gaps):
  - No barn climate projection exists. `WeatherView` carries outdoor `tMinC`/`tMaxC`/`relativeHumidityPct` (`protocol.ts:1152-1166`), but `TurnContext` has no housing interior temperature, humidity or heat index (`protocol.ts:1191-1219`), so the widget cannot be built from current data. - still open
  - `Hud` renders weather in one muted line (`farm-summary.tsx:83-89`); there is no frost-tonight chip, no ventilation status and no herd-health link beside it. - still open
  - The health-support effect is engine-side only (`automation-effects.ts:368-400`); nothing in `_astro` reads `AUTOMATION_VENTILATION_DONE` or explains that a capped herd produces a no-op night. - still open
  - `automationPlan` has no ventilation semantics: the same condition/rule/power lines would render for a scraper, an egg collector or a camera (`automation-plan.ts:39-57,193-237`). - still open
  - The nightly miss reasons (`power_unavailable`, `no_execution_seam`, `asset_already_executed_tonight`) are persisted but never shown (`automation.ts:73-80,693-733`). - still open
  - `FarmBoard` shows a health band but no barn climate, no frost exposure and no "protected tonight" state (`farm-board.tsx:238-288`). - still open
  - `WorkforcePanel` has no automation hours line, so the 0.75 / 0.25 trade is invisible (`workforce-panel.tsx`). - still open
  - `TurnContext.alerts` is `readonly unknown[]` (`protocol.ts:1197`); frost and power alerts are rendered as free text by `summaryOf` (`office-dialog.tsx:615-627`) rather than as a structured, actionable frost card. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
