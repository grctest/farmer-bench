# Egg collector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-07-egg-collector.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the collector can be bought and bound through generic automation tools, but there is no collector card, morning egg card, withdrawal chip or flock link in the dashboard.

## What the prompt asks for

- Show the collector's output as a real egg lot: roughly 0.08 dozen per hen, valued at the market egg price.
- Make the 200+ hen gate concrete before purchase.
- Teach the daily loop: collect overnight, grade in the morning, sell when price and withdrawal allow.
- Upkeep: 2 kW, condition wear, a 200,000¢ service.
- Keep the withdrawal gate intact: eggs from a treated flock are blocked from sale even if collected.
- A Poultry barn machine slot, an Automation card, a morning "Eggs collected" inbox card and a sale suggestion.
- A collector card with condition bar, 10% marker, 2 kW chip, rule chip, bound flock, last run and dozens collected.
- A morning egg card with dozens, grade, market price per dozen, withdrawal chip and a Sell action.
- A flock link back to the layer flock; a power card; an empty state with cost and hen requirement.
- Warnings: scale not met, no flock bound, no power, worn out, withdrawal active, storage full.
- Prices are real: the dozen price shown is the catalog/market price, not a hardcoded guess.
- Crew panel 1.25 h/day saved / 0.5 h still required; manual egg collection remains.
- AI cockpit shows lots created and whether the model sold or held them.
- Keyboard path, text+icon condition/withdrawal/power, tabular dozens/prices/dates, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy collector with flock-size check | partial | partial | partial | `buy_automation` specialist tool; generic preview, no 200-hen gate explanation |
| Bind rule to the flock | partial | partial | partial | `set_automation` accepts rule + herdId; no rule drawer or bound flock chip |
| Collector card / machine slot | no | no | no | `holdings-card.tsx` has no automation section; the farm board has no machine slot |
| Morning egg card with dozens/grade/price | no | partial | no | Inbox can show informational output; no egg-lot card, grade or price
| Withdrawal chip blocks egg sale | partial | partial | partial | `WITHDRAWAL_ACTIVE` is explained in `language.ts` after a failed sale; no chip with days |
| Flock link | partial | partial | no | Herd tile selection exists, but no link from an egg result to the flock |
| Condition, power, last run | no | partial | no | `get_automation_status` only, as an inbox entry |
| Service with cost confirm | partial | partial | partial | `service_automation`; fee not previewed |
| Power card | partial | partial | partial | `get_power_status` exists; no power card |
| Catalog egg price (not hardcoded) | no | partial | no | Inventory shows lot value only; no per-dozen egg price surface |
| Crew labour saved/remaining | partial | partial | no | `workforce-panel.tsx` has no automation hours |
| AI lot creation and sell/hold decision | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `holdings-card.tsx` has no collector card and `Hud` has no power card; automation assets are not in `TurnContext`.
- `action-catalog.ts` has no collector verbs; tools are specialists with raw names in More tools.
- `journal-panel.tsx` has no morning egg card and no withdrawal countdown; Inbox cannot link to a flock.
- `view-model.ts` herd tiles have no egg/dozens/withdrawal fields; `language.ts` only maps the generic withdrawal code.
- `schema-form.tsx` shows `ruleType`/`herdId` without a flock picker or rule explainer.
- `preview-results.tsx` cannot show expected dozens or market value.
- `suggestions.ts` never suggests selling eggs; `tutorial.ts` has no egg objective.

## Proposed UX

- **Collector card (Automation panel):** condition bar with 10% marker, 2 kW chip, rule chip, bound flock, last run and "collected today: 12.4 dozen". A "1.25 h saved / 0.5 h needed" footer.
- **Morning egg card (inbox):** "Eggs collected - 12.4 dozen, grade A, 320¢/dozen = 3,968¢" with a withdrawal chip ("Withdrawal: 4 days") and a Sell action that is disabled while withdrawal is active with the reason.
- **Flock link:** "Open layer flock" from both the collector card and the egg card.
- **Rule drawer:** overnight continuation selected; a flock picker; unbound state "No flock bound - nothing is collected" with Bind flock.
- **Power card:** 2 kW draw and grid/backup state.
- **Empty state:** "No egg collector. Hens lay every day; a collector costs X¢ and needs 200+ hens."
- **Flow:** flock > 200 -> buy -> bind -> overnight collection -> morning card -> grade/sell (or blocked by withdrawal) -> flock link.

## Data and server needs

- Add `automationAssets` and `power` to `TurnContext`, with the bound flock and last-run dozens.
- Expose egg lots with dozens, grade, catalog price and withdrawal end day in inventory or a dedicated `eggLots` block.
- Emit a morning egg `InboxEntryView` with dozens, grade, price, value and withdrawal state.
- Return purchase/service details in `PreviewResult.details`.
- Surface the 200-hen minimum and 20-asset cap from the profile.

## Accessibility

- Keyboard path to the card and dialogs.
- Condition, withdrawal and power use text + icon.
- Dozens, prices and dates use tabular figures with units.
- Reduced motion disables the conveyor animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The egg price shown matches the catalog/market value.
- [ ] Withdrawal blocks egg sale with the days remaining.
- [ ] Power loss or a worn collector stops collection with a next action.
- [ ] The 200-head minimum and cap are enforced clearly.

## Core dependencies (out of scope)

- The 0.08 dozen/head yield, condition decay and power gating are engine rules.
- Egg grading and prices are catalog/engine truth.
- Flock production, health and withdrawal come from the livestock system.
- Power comes from the power system.
