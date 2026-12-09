# Auto feeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-01-auto-feeder.md` against the current FarmBench dashboard.

## Verdict

Partially supported - buy, bind, service and status tools exist for the auto feeder, but there is no Automation card, target-herd rule editor, nightly log or power panel in the dashboard.

## What the prompt asks for

- Buy an auto feeder after a 40-head scale gate, with capital, annual upkeep, 3 kW load, 1.5 h/day saved and 0.5 h/day still required shown before purchase.
- Bind the `auto_feeder` rule to an explicit target herd; an unbound feeder must visibly do nothing rather than feed every herd.
- A Machinery card in Holdings plus an Automation panel: name, condition bar with a 10% service marker, rule chip, target herd, power load, last run/outcome and labour saved.
- A rule drawer with a rule picker (irrigation timer, frost heater, auto feeder, security, overnight continuation), target picker, "what this rule does" explainer and the enabling tool when no matching asset exists.
- A nightly farm-log line: "Auto feeder fed North herd 480 kg" or "did not run: no power"; a no-op night must say "ran, delivered 0 kg - no feed in inventory", never "applied".
- Service before condition hits zero, with a cost confirm; sell the asset for resale to cash and removal from NAV.
- A Power card: grid status, backup generator kW, total automation load and reserve bar; report a grid outage.
- Warnings: scale not met, no rule, no target, no power, condition low, feed empty, duplicate purchase; the 20-asset cap.
- Empty state with cost, head requirement and the labour trade-off.
- Crew panel line for 1.5 h saved / 0.5 h required; the manual feed action stays available.
- AI cockpit view of purchase, binding, service and outage response.
- Keyboard path, text+bar condition/power, tabular units, readable nightly log, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy auto feeder with preview | partial | partial | partial | `buy_automation` is a specialist tool in More tools; `ActionDialog` shows a generic dry-run summary, not capital/upkeep/labour |
| Bind rule and target herd | partial | partial | partial | `set_automation` schema exposes ruleType/herdId; no rule drawer, explainer or "no target" state |
| Automation card in Holdings | no | no | no | `holdings-card.tsx` lists animals, equipment, workers, buildings and inventory only; automation assets are absent |
| Condition bar, rule chip, last run | no | partial | no | `get_automation_status` returns assets and rules but only as an inbox entry when called |
| Nightly farm-log line | no | no | no | No nightly log projection; `journal-panel.tsx` only records the player's submitted turns |
| Honest no-op labelling | no | no | no | Nothing surfaces a no-op; the engine's night effect is invisible in the UI |
| Service with cost confirm | partial | partial | partial | `service_automation` tool exists; cost is known only from the result |
| Sell asset and NAV update | partial | partial | partial | `sell_automation` exists; there is no asset list to sell from |
| Power card and outage report | partial | partial | partial | `get_power_status` and `report_grid_outage` tools exist; no HUD power card |
| Crew panel labour saved/required | partial | partial | no | `workforce-panel.tsx` lists workers and duties, not automation hours |
| AI purchase/bind/service decisions | no | no | no | `AIScreen.tsx` raw log; `RunDetail.tsx` transcript lists tool names only |

## Gaps

- `TurnContext` has no automation-asset or power block. `holdings-card.tsx` therefore cannot render a Machinery > Automation section, and `Hud` has no power card.
- `action-catalog.ts` has no automation definitions; the tools are specialists, so in Guided Farm they are reachable only through More tools, which shows the raw tool name in `tool-index-dialog.tsx`.
- `schema-form.tsx` renders `ruleType`, `herdId`, `triggerPct` and `amount` as raw fields with no rule explainer, default hints or target picker.
- `preview-results.tsx` shows code/sections, not capital, upkeep, power load or the labour trade-off.
- `journal-panel.tsx` has no nightly log and cannot show "did not run: no power" as a persistent line.
- `workforce-panel.tsx` has no automation labour line.
- There is no rule-drawer concept anywhere; `set_automation` is an undifferentiated form.

## Proposed UX

- **Automation panel (Holdings > Machinery):** a section listing automation assets as cards. Auto feeder card: name, condition bar with a 10% marker, rule chip ("Auto feeder"), target herd, "3 kW", last run and outcome, and "1.5 h saved / 0.5 h needed".
- **Rule drawer:** opened from the card. A rule picker lists the five standing rules with plain-language summaries; choosing auto feeder reveals a herd picker. An "Unbound" state says "No rule bound - nothing will run" with a "Bind rule" primary action.
- **Nightly log:** a "Farm log" card with one line per night (day, asset, delivered kg, or the exact miss reason). A no-op reads "Auto feeder ran, delivered 0 kg - no feed in inventory" with a link to buy feed.
- **Power card:** grid status with text, generator kW, total automation load, reserve bar and a "Report outage" action.
- **Purchase dialog:** capital, annual upkeep, 3 kW, 1.5 h/day saved, 0.5 h/day still required, and "Herd size 32 - 40 required" when the gate fails.
- **Service dialog:** condition, fee and "Service to 100%" confirm.
- **Sell dialog:** resale value and "Removes from NAV" note.
- **Flow:** Holdings -> Automation -> Buy -> bind rule/target -> nightly log -> service at the alert -> outage -> report -> power restored.

## Data and server needs

- Add an `automation` block to `TurnContext`: assets (id, kind, conditionPct, rule, targetId, powerKw, lastRun, outcome), standing rules, total load kW, backup kW, labour saved/required, service-due list and the 20-asset cap.
- Add a `power` block (grid up/down, cause, outage days left, generator fuel, reserve nights) - `observation.machinery.power` already carries most of it.
- Add a nightly farm log or expose the night effect results as `InboxEntryView` entries (day, asset, delivered quantity, reason).
- Return purchase/service/sell details (cost, proceeds, NAV change) in `PreviewResult.details`.
- Keep `get_automation_status` as the canonical read; the UI should render its structured data rather than free text.

## Accessibility

- Keyboard path Holdings -> Machinery -> Automation card -> rule drawer; dialogs trap focus.
- Condition and power use text + bar + icon, not color alone.
- kW, hours and kilograms use tabular figures with units.
- The nightly log is a readable list, not a canvas.
- Reduced motion removes the machine-running animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unbound feeder visibly does nothing rather than feeding every herd.
- [ ] A no-op night is labelled as a no-op, not as applied.
- [ ] Power loss stops the machine and names the next action.
- [ ] Condition decay and the 10% service-due alert are visible.
- [ ] The 40-head minimum and 20-asset cap are enforced with clear messages.
- [ ] Resale removes the asset from NAV and returns cash once.

## Core dependencies (out of scope)

- The exact nightly effect (2 kg/head), condition decay, service threshold and power gating are engine rules; the UI displays them.
- Feed inventory and herd capacity come from the livestock and storage systems.
- Grid outage and generator behavior come from the power system.
- Labour-hour valuation is the worker/capacity system's truth.
