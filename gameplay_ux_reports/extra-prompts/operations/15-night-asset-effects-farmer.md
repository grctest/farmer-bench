# Night asset effects - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/15-night-asset-effects-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine gates each automation asset on power and service, applies its effect once per night and wears it once only when it did real work, and the Equipment desk exposes condition, rule, power and upkeep records, but there is no Asset rack with badges and no Night brief that says what each asset did or why it was skipped.

## What the prompt asks for

- An Asset rack: one card per automation asset with effect summary, power badge, service badge, condition bar and a "last night" line.
- Power gates the effect; an unpowered asset applies nothing.
- Service gates eligibility; a lapsed asset is ineligible until serviced.
- Each night applies the asset's effect exactly once.
- Wear is charged once per night, not per call or per log line.
- Honest negatives: cutting power or letting service lapse shows "did not run", not a silent skip.
- The Night brief reports what each asset did ("Irrigation controller - watered 12 beds - wear 2%").
- Maintenance is planned from a condition history, one line per night.
- The student learns that automation has upkeep, not just a purchase price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Asset list with effect, power, service, condition | partial | partial | partial | Equipment desk automation list and rule drawer read generic records (`equipment-desk.tsx:1339-1410`, `automation-plan.ts:40-55`); `get_automation_status` reports everything (`operations.ts:778-830`) but is a specialist tool |
| Power badge | partial | partial | partial | Power panel lists assets, alerts and outages (`power-panel.tsx:119-160`); per-asset power state is not joined to the automation list |
| Service badge and countdown | partial | partial | partial | A generic service queue table reads `serviceDueDay`, days left, fee and resale from records (`equipment-desk.tsx:1570-1615`, `automation-plan.ts:285-299`); the engine's per-asset `serviceDue`, `wornOut` and eligibility (`automation-assets.ts:645-706`) are not joined to it |
| Power gate enforced | yes (engine) | yes (engine) | yes (engine) | `runNightAutomations` checks `powerAvailable` and `automationLoadWithinBackup` before executing (`automation.ts:524-527`); paused assets are listed by `pausedAutomationAssetsForState` (`automation-assets.ts:306-340`) |
| Service gate enforced | yes (engine) | yes (engine) | yes (engine) | A worn-out asset is never returned by `assetForRule`/`assetsForRuleKind` (`automation-assets.ts:340-365`); servicing restores it (`:529-560`) |
| One effect per night | yes (engine) | yes (engine) | yes (engine) | `executeAutomationAsset` runs one effect per asset (`automation.ts:182-222`), and `wornAssets` prevents a second execution in the same pass (`:514-530`) |
| One wear per night | yes (engine) | yes (engine) | yes (engine) | `useAutomationAsset` decrements condition by exactly one and only when `didWork` (`automation-assets.ts:245-265`, `automation.ts:188-221`) |
| "Did not run" negative state | no | no | no | Skips are engine-internal (`automation.ts:524-527`); no UI says "no power - no effect, no wear" |
| Night brief per asset | no | no | no | `DayResultObservation` carries notices (`observe.ts:2864-2876`) but no frontend reads `yesterday`; the day recap is a generic delta list (`day-recap-dialog.tsx:20-50`) |
| Condition history (one line per night) | no | no | no | Only the current `conditionPct` is shown in the rule drawer; no history is projected |
| Service action reachable | no | partial | partial | `service_automation` (`operations.ts:746-775`) is a specialist tool with no curated frontend entry (`action-catalog.ts:1250-1265`) |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- There is no Asset rack. Automation appears as a generic record list inside the Equipment desk (`equipment-desk.tsx:1339-1410`), and power is a separate panel (`power-panel.tsx:119-160`), so the player cannot see power, service and condition for one asset together.
- The service queue table shows generic record fields (`equipment-desk.tsx:1570-1615`) but no asset card joins service state with power state and the last-night effect; `automationServiceObservation` and `automationAssetConditionAlerts` (`automation-assets.ts:645-730,801-830`) reach only the specialist status tool and the alerts list.
- Skips are silent: when power is out, `runNightAutomations` simply does not execute, and no notice is appended for the skip; the "no effect, no wear" line the prompt asks for does not exist.
- Effect notices are appended per asset (`automation.ts:129-178`), but notices are not exposed in `TurnContext` and the journal has no notices tab (`journal-panel.tsx:30-125`), so the "last night" line has no source.
- There is no condition history, so planning maintenance before a breakdown is impossible; the only signal is the generic service-due alert.
- The power panel shows a fleet summary and outages but no per-asset eligibility (`power-panel.tsx:119-160`).
- `service_automation` is hidden in "More chores" (`GameScreen.tsx:865-880`), so the main maintenance verb is three clicks deep.

## Proposed UX

- **Asset rack (Equipment > Automation):** a grid of compact cards, one per asset: icon, name, one-line effect ("waters 12 beds at dawn"), power badge ("Powered" or "No power - generator down"), service badge ("Serviced" or "Service due in 2 nights"), a condition bar with "74%", and a "Last night: watered 12 beds - wear 1%" line.
- **Power badge detail:** clicking it opens the power source, "Grid down - backup generator carries 6 of 9 kW. This asset is paused."
- **Service badge detail:** "Service costs $180 and restores 100%. It will be ready tomorrow night." with the Service button inline.
- **Skipped card state:** a muted card with "Did not run - no power. No effect, no wear." so a skip is never mistaken for a quiet success.
- **Night brief:** a short list at day start, one line per asset: ran / skipped, effect summary, wear charged once, and the resulting condition. It reuses the existing `yesterday` observation rather than inventing a new log.
- **Condition history:** an expandable strip under the condition bar, one line per night ("Day 40: ran, -1% -> 74%"), so a double charge would be visible as two lines.
- **Maintenance planner:** a small "Service queue" ordered by nights until due, with the total cost.
- **Empty state:** "No automation assets yet. Buy one to automate night work."
- Primary flow: scan the rack -> open a card -> read power and service -> service or restore power -> read the Night brief next morning -> confirm one effect and one wear line.

## Data and server needs

- Expose installed assets with `id`, `kind`, `conditionPct`, `wornOut`, `serviceDue`, `serviceDueDay`, `serviceCostCents` and `enablingTool` from `automationServiceObservation` (`automation-assets.ts:645-706`) in `TurnContext`.
- Expose per-asset power eligibility from `pausedAutomationAssetsForState` (`automation-assets.ts:306-340`), plus `automationLoadKw` and `automationLoadWithinBackup` (`observe-views.ts:1665-1668`).
- Add a structured `NightAssetBrief` from the Night loop's `executions` and effect notes (`automation.ts:129-178,498-560`) with `assetId`, `ran`, `skipReason`, `effectSummary`, `wearCharged` and `conditionAfter`; do not derive it in the client.
- Persist a bounded per-asset wear history (one entry per night) beside `conditionPct`, or project it from the existing notices.
- Type the asset records in `EntityRecordView` with stable field names instead of regex-matched keys (`automation-plan.ts:40-55`).
- The power and service gates and the once-per-night rule stay engine authority (`automation.ts`, `automation-assets.ts`, `power-system.ts`); the UI displays them.

## Accessibility

- Power and service are icon plus text, never colour alone.
- Condition is a bar plus a percentage; wear lines carry units ("1%") and tabular figures.
- The rack is keyboard-navigable and each card announces its eligibility and last-night line.
- Reduced motion: condition updates instantly; no spinning machinery.
- Sound is opt-in: a soft hum when an asset runs and a quiet clunk when it is skipped.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need power and maintenance.
- **Likely misconception:** "Bought automation runs forever for free." The power, service and wear badges correct it.
- **First success:** a powered, serviced asset doing its job and showing exactly one wear line.
- **Teaching order:** asset card -> power -> service -> night effect -> wear -> skip states.
- **Safe practice:** Practice mode; power can be toggled and service is receipted.

## Usability risks

- **An unpowered asset still runs** - prevention: the power gate is enforced and the card says "did not run"; recovery: the power badge and toggle.
- **Wear is charged twice** - prevention: one charge per night and one log line (`automation-assets.ts:245-265`); recovery: the condition history sums to one line per night.
- **A lapsed asset looks fine** - prevention: the service badge counts down; recovery: service is one click from the card.
- **Trust risk - the card's condition disagrees with the log** - prevention: both come from the engine's asset state; recovery: "Report a mismatch" keeps the night and asset id.

## Emotional experience and pacing

- **Before:** stewardship - the farm's helpers need care.
- **During:** simple maintenance decisions with clear costs.
- **After:** quiet satisfaction when every asset ran and none was overcharged.
- **Peak and ending:** the peak is the first full night of automation; the ending is a healthy rack. Remove the feeling that automation is a black box or a trap.

## Juice and feedback moments

- **Asset runs** (level 2): the effect line lands in the Night brief and the condition bar drops one notch; reduced motion: static line and bar; sound: a soft mechanical hum, opt-in.
- **Service restored** (level 2): the service badge resets and the card glows once; reduced motion: static badge; sound: a short wrench-and-chime, opt-in.
- **All assets healthy** (level 3): the rack settles with every badge green and the night summary closes; reduced motion: static rack; sound: a warm maintenance motif, opt-in.

## Open questions

- Should wear be visible per night or only as a total condition?
- Is power a farm-wide switch or per asset, and how should the player learn the difference?
- Should a skipped night ever auto-notify, or is the Night brief enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unpowered asset applies no night effect, and the card says so.
- [ ] An unserviced asset is ineligible until serviced.
- [ ] Each asset applies its effect exactly once per night.
- [ ] Wear is charged exactly once per night, and the history shows one line per night.
- [ ] Power status, service state and the single wear charge are inspectable each night.

## Core dependencies (out of scope)

- The engine owns asset profiles, the power and service gates, and the once-per-night effect and wear (`automation.ts`, `automation-assets.ts`); the UI displays them.
- Farm utilities determine power availability (`power-system.ts`); the asset card reflects the utility state.
- Crew hours for service come from the labour systems; the receipt reports the settlement.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - There is no Asset rack. Automation appears as a generic record list inside the Equipment desk (`equipment-desk.tsx:1339-1410`), and power is a separate panel (`power-panel.tsx:119-160`), so the player cannot see power, service and condition for one asset together.
  - The service queue table shows generic record fields (`equipment-desk.tsx:1570-1615`) but no asset card joins service state with power state and the last-night effect; `automationServiceObservation` and `automationAssetConditionAlerts` (`automation-assets.ts:645-730,801-830`) reach only the specialist status tool and the alerts list. - likely addressed - verify (Night desk)
  - Skips are silent: when power is out, `runNightAutomations` simply does not execute, and no notice is appended for the skip; the "no effect, no wear" line the prompt asks for does not exist.
  - Effect notices are appended per asset (`automation.ts:129-178`), but notices are not exposed in `TurnContext` and the journal has no notices tab (`journal-panel.tsx:30-125`), so the "last night" line has no source.
  - There is no condition history, so planning maintenance before a breakdown is impossible; the only signal is the generic service-due alert.
  - The power panel shows a fleet summary and outages but no per-asset eligibility (`power-panel.tsx:119-160`).
  - `service_automation` is hidden in "More chores" (`GameScreen.tsx:865-880`), so the main maintenance verb is three clicks deep.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
