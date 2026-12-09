# Robotic milker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-02-robotic-milker.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the milker asset and `set_milking` rule exist behind generic automation tools, but there is no milker card, payback panel, herd milking chip or stamp-only honesty note in the UI.

## What the prompt asks for

- Present an 18,000,000¢ capital decision with a payback story: 4 h/day of milking labour saved, 1.5 h/day still needed.
- State exactly what the robot does: it marks the herd milked for the day; milk still comes from the milking path. The UI must never claim the robot mints milk.
- Teach upkeep: 6 kW load, nightly condition wear, a 900,000¢ service, and a worn robot that stops.
- Make `set_milking` binding real and visible: whether the rule is bound to the dairy herd.
- Keep manual milking available so a power cut or broken robot never silently strands the herd.
- A dairy barn machine slot, an Automation card, a "Milking covered today" chip, and service/power alerts.
- A nightly log: "milked the dairy herd - missed milkings 0" or "did not run: no power".
- A herd chip: "Milked today by robot" vs "Not milked - action needed", linking to both the robot and the manual action.
- An investment panel: capital, annual upkeep, payback estimate in days, comparison against manual labour.
- Warnings: no power, worn out, rule unbound, no lactating herd, herd not milked today.
- 40-head minimum and asset cap enforced; resale updates cash and NAV once.
- Crew panel shows saved/residual labour; AI cockpit shows whether the model serviced in time and handled a power cut.
- Keyboard path, text+icon status, payback chart text summary, tabular money, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy robotic milker with payback preview | partial | partial | partial | `buy_automation` specialist tool; the generic `ActionDialog`/`PreviewResults` shows no capital, payback or labour comparison |
| Bind `set_milking` to the dairy herd | partial | partial | partial | `set_automation` accepts `ruleType: set_milking` and `herdId`; no rule drawer or bound/unbound chip |
| Milker card and herd milking chip | no | no | no | No automation card in `holdings-card.tsx`; herd tile/selected entity shows no milking state |
| "Robot stamps the day, does not mint milk" honesty | no | no | no | `get_automation_status` returns a `milkingEffect` note, but the UI never renders it |
| Manual milking fallback | partial | partial | partial | `manage_livestock` collect / `manage_dairy` tools exist; no linked fallback from a robot failure |
| Nightly log and missed milkings | no | no | no | No nightly log projection; journal only records player turns |
| Service with cost confirm | partial | partial | partial | `service_automation` exists; the 900,000¢ fee is not shown before confirmation |
| Power card and outage handling | partial | partial | partial | `get_power_status`/`report_grid_outage` exist; no power card or "did not run" alert |
| Crew labour saved/residual | partial | partial | no | `workforce-panel.tsx` lists workers, not automation hours |
| Resale cash/NAV update | partial | partial | partial | `sell_automation` exists; no asset list from which to sell |
| AI service/outage decisions | no | no | no | `AIScreen.tsx` raw log; transcript tool names only |

## Gaps

- `TurnContext` and `holdings-card.tsx` expose no automation assets, so the milker has no machine slot or card.
- `action-catalog.ts` does not define automation actions; `buy_automation`/`set_automation` are specialists labelled with raw tool names in More tools.
- There is no payback panel and no labour comparison; `schema-form.tsx` shows `assetKind`/`ruleType` as raw text.
- `get_automation_status` already returns `milkingEffect: 'stamp-only: missedMilkings/lastMilkDay; call collect for a graded milk lot...'`; nothing in `_astro` reads it.
- `view-model.ts` drops `lactationDay` and tank fields, so a "milked today" chip cannot be derived in the UI.
- `workforce-panel.tsx` has no automation labour line.

## Proposed UX

- **Milker card (Holdings > Machinery > Automation):** condition bar with a 10% marker, 6 kW chip, rule chip (`set_milking`), bound herd, last run, "4 h saved / 1.5 h needed".
- **Investment panel (purchase dialog):** capital, annual upkeep, payback estimate in days and a side-by-side with manual milking labour. A "What it does / What it does not do" list: "Marks the herd milked for the day" / "Does not create milk - milk comes from the milking path".
- **Herd milking chip:** on the Dairy herd screen, "Milked today by robot" (green text + icon) or "Not milked - action needed" (icon + text) with two links: View milker and Milk manually.
- **Nightly log:** "Robotic milker milked the dairy herd - missed milkings 0" or "did not run: no power", plus a link to the manual action.
- **Rule drawer:** `set_milking` with a herd picker and an unbound state: "No set_milking rule - the robot is idle" + "Bind rule".
- **Failure path:** no power -> a card with "Milk manually" and "Check power"; worn -> "Service" with the fee.
- **Flow:** buy -> bind -> nightly stamp -> milk check/tank still verified -> service -> outage fallback.

## Data and server needs

- Add `automationAssets` (including `milkingEffect`, `missedMilkings`, `lastMilkDay`) and a `power` block to `TurnContext`.
- Expose the herd's milking-day state (milked by robot/manual/not milked) so the chip is authoritative.
- Add a nightly log or inbox entries for robot outcomes.
- Return purchase details (capital, upkeep, payback inputs) and service fee in `PreviewResult.details`.
- Surface labour saved/residual from the automation profile in the workforce projection.

## Accessibility

- Keyboard path barn -> milker card -> actions; the purchase dialog traps focus.
- Status uses text + icon; the payback chart has a text summary.
- Money uses tabular figures and a consistent currency format.
- Reduced motion disables the robot animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The UI never claims the robot creates milk; it marks the milking day.
- [ ] A power cut or worn condition stops it and offers manual milking.
- [ ] The 40-head minimum and asset cap are enforced clearly.
- [ ] The herd shows a clear "not milked" state when both paths fail.

## Core dependencies (out of scope)

- The exact `set_milking` effect, condition decay and power gating are engine rules.
- Milk production, tank temperature and mastitis come from the dairy system.
- Generator and grid behavior come from the power system.
- Labour-hour valuation is the worker system's truth.
