# Auto feeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-01-auto-feeder.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - automation records, a generic rule drawer and a power panel exist in the Equipment desk, and the engine publishes the purchase profile and labour math, but there is no feeder card, no target-herd picker, no nightly log and no labour line anywhere in the dashboard.

## What the prompt asks for

- Buy an auto feeder after a 40-head scale gate, showing capital, annual upkeep, 3 kW, 1.5 h/day saved and 0.5 h/day still required.
- Bind the `auto_feeder` rule to an explicit target herd; an unbound feeder must visibly do nothing rather than feed every herd.
- A Machinery card in Holdings plus an Automation panel: name, condition bar with a 10% service marker, rule chip, target herd, power load, last run/outcome and labour saved.
- A rule drawer with a rule picker (irrigation timer, frost heater, auto feeder, security, overnight continuation), a target picker, a "what this rule does" explainer, and the enabling tool when no matching asset exists.
- A nightly farm-log line: "Auto feeder fed North herd 480 kg" or "did not run: no power"; a no-op night must say "ran, delivered 0 kg - no feed in inventory", never "applied".
- Service before condition hits zero with a cost confirm; sell the asset for resale to cash and removal from NAV.
- A power card: grid status, backup generator kW, total automation load, reserve bar, and a "Report outage" action.
- Warnings for scale not met, no rule, no target, no power, low condition, empty feed inventory and duplicate purchase; the 20-asset cap.
- An empty state with the cost, the head requirement and the labour trade-off.
- A crew-panel line for 1.5 h saved / 0.5 h required, with manual feeding still available.
- An AI cockpit view of the purchase, binding, service and outage response.
- Keyboard path, text + bar condition/power, tabular units, a readable nightly log and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy feeder with a full preview | partial | partial | partial | `buy_automation` is a specialist tool (`operations.ts:673-720`); the profile carries the numbers (`automation-profiles.ts:68-78`) but the generic dialog preview shows only code and changed sections (`action-dialog.tsx:133-200`); the scale gate refuses with `SCALE_NOT_MET` (`automation-assets.ts:172-173`) |
| Bind rule and target herd | partial | partial | partial | `set_automation` (`operations.ts:387`); the rule drawer lists Rule and Target as key/value lines (`equipment-desk.tsx:1405-1435`, `automation-plan.ts:217-234`); the unbound warning exists (`automation-plan.ts:59`, `:201-203`); there is no herd picker inside the drawer |
| Automation card in Holdings | no | partial | no | Holdings has no automation section (`holdings-card.tsx:248-329`); an Automation list lives in the Equipment desk reached through the Farm Office (`equipment-desk.tsx:1334-1396`) |
| Condition bar with a 10% marker and last run | partial | partial | no | Condition appears only as a text line in the rule drawer (`automation-plan.ts:231-233`); the threshold exists in the engine (`automation-assets.ts:643`) but there is no gauge or marker, and last run is not shown |
| Nightly farm-log line | no | no | no | Automation Night notes are appended to `state.notices` (`automation.ts:131-180`); no `_astro` component reads notices |
| Honest no-op labelling | no | no | no | No-op codes exist (`automation.ts:115-123`, `automation-effects.ts:94-105`, `:145-153`) but nothing surfaces them |
| Service with cost confirm | partial | partial | partial | `service_automation` (`operations.ts:746-778`); the annual fee is in the profile (`automation-profiles.ts:70`); the generic preview does not itemize it |
| Sell asset and NAV update | partial | partial | partial | `sell_automation` at condition-scaled NAV (`operations.ts:721-745`); no dedicated asset list to sell from beyond the Automation list |
| Power card and outage report | partial | partial | partial | `PowerPanel` (`power-panel.tsx:112-285`); `get_power_status` and `report_grid_outage` exist (`operations.ts:834-905`); `PowerAsset` has no grid status, cause or outage days (`power-plan.ts:36-43`) |
| Crew panel labour saved/required | partial | partial | no | `get_automation_status` reports `labour` (`operations.ts:817`, `automation-assets.ts:431-458`); `workforce-panel.tsx` shows no automation hours |
| AI purchase/bind/service decisions | no | no | no | The AI screen lists runs and links to transcripts (`AIScreen.tsx:969-1007`) |

## Gaps

- `action-catalog.ts` has no automation verbs; `buy_automation`, `set_automation`, `service_automation` and `sell_automation` are tool-index entries only, so Guided Farm reaches them through More tools.
- The nightly outcome - the heart of the prompt - is written to `state.notices` (`automation.ts:131-180`) and is never rendered; a player cannot tell a fed herd from a no-op.
- `get_automation_status` already returns assets with `wornOut`, `serviceDue`, `enablingTool`, `labour`, `totalLoadKw`, `backupCapacityKw` and `loadWithinBackup` (`operations.ts:779-830`), but the UI reads automation from generic records (`equipment-desk.tsx:332`) and drops all of it.
- The rule drawer is a generic key/value list (`equipment-desk.tsx:1405-1435`) with no rule explainer, no target picker and no "what this rule needs" guidance.
- Condition has no bar or 10% marker, and there is no per-asset card - only a list row plus a drawer.
- `PowerPanel` derives power from machine fields (`power-plan.ts:112-180`) and ignores the observation's authoritative `power.gridUp`, `cause`, `outageDaysRemaining` and `generatorFuelL` (`observe-views.ts:2297-2306`) and the `automation.loadKw` / `withinBackup` seam (`observe-views.ts:1665-1667`).
- `suggestions.ts:97-341` never nudges "bind the feeder" or "service automation"; `tutorial.ts:70-107` has no automation objective.
- No autonomy label tells the player whether a model bound, serviced or sold the asset.

## Proposed UX

- **Automation panel (Equipment desk):** replace the list with cards. An auto-feeder card shows the name, a condition gauge with a tick at 10%, a rule chip ("Auto feeder"), the target herd, a "3 kW" chip, last run and outcome, and "1.5 h saved / 0.5 h still needed".
- **Rule drawer:** a rule picker with plain-language summaries, a herd picker when the auto feeder is chosen, a "what this rule does" paragraph, and an explicit unbound state: "No rule bound - nothing will run" with a primary "Bind rule" button.
- **Nightly log card:** one line per night - day, asset, delivered kg, and the exact miss reason. A no-op reads "Auto feeder ran, delivered 0 kg - no feed in inventory" with a link to buy feed. The log is a list, not a canvas.
- **Power card:** grid status in words, cause, outage days remaining, generator kW, total automation load, reserve bar and a "Report outage" action.
- **Purchase dialog:** capital, annual upkeep, 3 kW, 1.5 h/day saved, 0.5 h/day still required, and "Herd size 32 - 40 required" when the gate fails.
- **Service dialog:** condition, fee and "Service to 100%" confirm.
- **Sell dialog:** resale value and a "Removes from NAV" note.
- **Primary flow:** Equipment desk -> Automation -> Buy -> bind rule and target -> read the nightly log -> service at the alert -> outage -> report -> power restored.

## Data and server needs

- Add a typed `automation` slice built from `get_automation_status` (`operations.ts:779-830`): assets (id, kind, condition, rule, target, power, last run, outcome), standing rules, profiles, labour, total load, backup capacity, service-due list and the 20-asset cap (`automation-assets.ts:56`).
- Expose the observation's `power` block (`observe-views.ts:2297-2306`) and the `automation.loadKw` / `withinBackup` seam (`observe-views.ts:1665-1667`) to the power card.
- Project the nightly automation notices (`automation.ts:131-180`) into a bounded log or `InboxEntryView` entries with day, asset, delivered quantity and reason.
- Return purchase/service/sell details (capital, fee, proceeds, NAV change) in `PreviewResult.details`.
- Add the automation labour line to the crew projection.

## Accessibility

- Keyboard path: Equipment desk -> Automation card -> rule drawer; dialogs trap focus.
- Condition and power use text + bar + icon, never colour alone.
- kW, hours and kilograms use tabular figures with units.
- The nightly log is a semantic list with day headings, not an image.
- Reduced motion removes the machine-running shimmer; sound is optional.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd eats daily, chores cost labour hours, and machines need upkeep.
- **Likely misconception:** buying the machine is the whole job. It still needs a bound rule, a target herd, power and service, so the card must show each as a separate state.
- **First success:** buy a feeder, bind it to the North herd, and read the first nightly log line with the kg delivered.
- **Teaching order:** the labour trade -> rule binding -> target herd -> power -> condition and service.
- **Safe practice:** the tutorial beat "let a machine do the morning feed" runs on a starter herd with manual feeding still available.

## Usability risks

- **Buying before the herd is big enough** - prevention: the purchase dialog shows current head against the 40-head minimum; recovery: the refusal links to holdings.
- **Leaving the rule unbound** - prevention: the card shows "no target" and the nightly log says nothing ran; recovery: "Bind a rule" is the primary button.
- **Reading a no-op as success** - prevention: a no-op night reads "ran, delivered 0 kg - no feed in inventory"; recovery: the line links to feed inventory.
- **Missing the service threshold** - prevention: the gauge marks 10% with an alert; recovery: one-click service restores condition for the annual fee.
- **Reading the labour saving as guaranteed** - prevention: "1.5 h/day saved (estimate)" sits beside "0.5 h/day still required", both in hours; recovery: the crew panel shows the actual hours after the machine runs.

## Emotional experience and pacing

- **Before:** curiosity mixed with price hesitation - is a machine worth it?
- **During:** quiet confidence as the nightly log comes in, pricked by power and condition alerts.
- **After:** relief at saved hours and honest annoyance when a no-op explains itself.
- **Peak and ending:** the first successful nightly feed line is the peak; the monthly labour summary is the ending. Remove mystery - the machine must never be a black box.

## Juice and feedback moments

- **First nightly run** (level 2): the log line types out with kg delivered and the labour counter ticks; reduced motion: instant line; sound: none.
- **Rule binding** (level 1, decision): the target herd chip snaps into the card; reduced motion: instant chip; sound: none.
- **Service** (level 1): the condition bar refills to 100%; reduced motion: instant bar; sound: none.

## Open questions

- Do students check the nightly log more than once, or does it need a weekly digest?
- Is 0.5 h/day of residual chore believable as a reason to keep crew assigned?
- Should a no-op night escalate to an alert after two in a row?
- Is the labour saved an estimate until the crew panel settles it, and when should it become a settled number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unbound feeder visibly does nothing rather than feeding every herd.
- [ ] A no-op night is labelled as a no-op, not as applied.
- [ ] Power loss stops the machine and names the next action.
- [ ] Condition decay and the 10% service-due alert are visible.
- [ ] The 40-head minimum and 20-asset cap are enforced with clear messages.
- [ ] The labour saved and still required are shown in the crew panel.
- [ ] Resale removes the asset from NAV and returns cash once.

## Core dependencies (out of scope)

- The exact nightly effect (kg/head), condition decay, service threshold and power gating are engine rules; the UI displays them.
- Feed inventory and herd capacity come from the livestock and storage systems.
- Grid outage and generator behaviour come from the power system.
- Labour-hour valuation is the worker/capacity system's truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
  - nightly log
  - rule-bound state
- **Still open** (this report's own Gaps):
  - `action-catalog.ts` has no automation verbs; `buy_automation`, `set_automation`, `service_automation` and `sell_automation` are tool-index entries only, so Guided Farm reaches them through More tools. - still open
  - The nightly outcome - the heart of the prompt - is written to `state.notices` (`automation.ts:131-180`) and is never rendered; a player cannot tell a fed herd from a no-op. - still open
  - `get_automation_status` already returns assets with `wornOut`, `serviceDue`, `enablingTool`, `labour`, `totalLoadKw`, `backupCapacityKw` and `loadWithinBackup` (`operations.ts:779-830`), but the UI reads automation from generic records (`equipment-desk.tsx:332`) and drops all of it. - still open
  - The rule drawer is a generic key/value list (`equipment-desk.tsx:1405-1435`) with no rule explainer, no target picker and no "what this rule needs" guidance. - still open
  - Condition has no bar or 10% marker, and there is no per-asset card - only a list row plus a drawer. - still open
  - `PowerPanel` derives power from machine fields (`power-plan.ts:112-180`) and ignores the observation's authoritative `power.gridUp`, `cause`, `outageDaysRemaining` and `generatorFuelL` (`observe-views.ts:2297-2306`) and the `automation.loadKw` / `withinBackup` seam (`observe-views.ts:1665-1667`). - still open
  - `suggestions.ts:97-341` never nudges "bind the feeder" or "service automation"; `tutorial.ts:70-107` has no automation objective. - still open
  - No autonomy label tells the player whether a model bound, serviced or sold the asset. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
