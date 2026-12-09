# Grain dryer controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-06-grain-dryer-controller.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the dryer controller and drying tools exist, but there is no wet-grain alert card, dryer batch planner, moisture gauge or cost preview in the dashboard.

## What the prompt asks for

- Make moisture the number that matters: wet grain in, a 15% target out, with drying cost shown in fuel and delivery.
- Teach the limits: a maximum bushels per call and a maximum air temperature; you cannot dry everything at once or too hot.
- Show the danger of skipping it: wet grain held too long risks spoilage and mycotoxin.
- Keep economics honest: use published fuel and delivery figures; never invent a per-night rate or per-point fee.
- Upkeep: 8 kW, condition wear and a 70,000¢ service; 60+ grain acres.
- A Grain handling card, a Dryer batch planner in the action catalog, and a wet-grain alert on the storage card.
- A controller card with condition bar, 10% marker, 8 kW chip, rule chip and last run.
- A batch planner: lot picker, moisture gauge with wet band, 15% target line, bushels capped at the per-call maximum, and a cost preview in fuel gallons + delivery cost.
- A heat note with the maximum drying air temperature as a safety limit; exceeding it is blocked with an explanation about heat damage.
- Warnings: lot too wet to hold, batch over cap, air temperature too high, no power, worn out, rule unbound.
- No invented numbers: only published constants; otherwise say "cost estimated from fuel price".
- Rejections leave the lot unchanged; the manual dryer batch action remains.
- Crew panel 0.5 h saved / 0.25 h required; AI cockpit shows batch sizing and whether moisture target/temperature limit were respected.
- Keyboard path, moisture gauge paired with a number, icon+text warnings, tabular units, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy dryer controller with preview | partial | partial | partial | `buy_automation` specialist tool; generic preview, no acre check or moisture story |
| Bind `overnight_work_continuation` | partial | partial | partial | `set_automation` accepts the rule; no rule drawer or bound state |
| Grain handling card / storage card | no | partial | no | `holdings-card.tsx` Inventory lists product id, qty, value and lots only; no moisture |
| Dryer batch planner with gauge and cap | partial | partial | partial | The batch is a `manage_storage` argument set; `schema-form.tsx` renders raw fields, no gauge, target line or slider |
| 15% target visible | no | no | no | No moisture gauge or target marker anywhere |
| Cost preview: fuel gallons + delivery | partial | partial | partial | Generic dry-run `PreviewResults` shows details when returned; no dedicated fuel/delivery panel |
| Air-temperature safety limit and heat-damage explanation | partial | partial | partial | The engine ignores caller `dryingTempC` and derives it from persisted dryer state; the UI does not explain this |
| Wet-grain alert and spoilage warning | partial | partial | no | Journal Alerts tab text; no storage-linked card or enabling action |
| Service with cost confirm | partial | partial | partial | `service_automation`; fee not previewed |
| Power card | partial | partial | partial | `get_power_status` exists; no power card |
| Crew labour saved/remaining | partial | partial | no | `workforce-panel.tsx` has no automation hours |
| AI batch decisions | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `holdings-card.tsx` inventory rows cannot show moisture, and `view-model.ts` has no grain/dryer view.
- `action-catalog.ts` has no dryer verbs; `manage_storage`/`buy_automation` appear as specialists with raw names in More tools.
- `schema-form.tsx` has no moisture gauge, bushel cap slider or cost preview; a number field for bushels is unbounded beyond schema min/max.
- `preview-results.tsx` only shows primitive details; there is no dedicated "fuel gallons / delivery cost / moisture after" panel.
- `journal-panel.tsx` cannot show a wet-grain alert with a "Dry this lot" action.
- `language.ts` has no dryer-specific copy for heat damage or "cost estimated from fuel price".
- `workforce-panel.tsx` has no automation labour line.

## Proposed UX

- **Wet-grain alert (storage card):** "Lot corn-014 at 22% moisture - dry before it spoils" with a "Dry this lot" action that opens the planner.
- **Dryer batch planner:** a lot picker, a moisture gauge with a wet band and a 15% target line, a bushels slider capped at the per-call maximum (with the cap stated as text), and a live cost preview: fuel gallons, delivery cost and the resulting moisture.
- **Heat note:** "Maximum drying air temperature is 60 °C - above this the grain is heat-damaged" with the current engine-set temperature. The batch cannot be submitted above the limit; the form explains that the temperature is set by the dryer, not the player.
- **Cost honesty:** if the fuel rate is not a published constant, the panel says "Cost estimated from fuel price", never a fabricated per-point fee.
- **Controller card:** condition bar with 10% marker, 8 kW chip, rule chip, last run.
- **Flow:** harvest wet grain -> alert -> planner -> preview (bushels, moisture before/after, fuel, delivery) -> confirm -> lot moisture drops and the cash line posts -> store or sell.

## Data and server needs

- Add a `grain`/`dryer` block to `TurnContext`: lots with moisture and bushels, dryer state (capacity, air temp, condition), the per-call cap, fuel price and delivery cost.
- Surface the wet-grain alert with a structured enabling action.
- Return dry-batch preview details (bushels, moisture before/after, fuel gallons, delivery cost, heat-damage risk) in `PreviewResult.details`.
- Add automation assets and power to the context.
- Emit the batch result as an `InboxEntryView` with the new moisture and costs.

## Accessibility

- Keyboard path to the planner; the moisture gauge is paired with a number ("22% -> 15%").
- Warnings use icon + text, not color alone.
- Bushels, %, gallons and money use tabular figures with units.
- Reduced motion disables the dryer animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 15% target is visible on the gauge.
- [ ] The per-call bushel cap is enforced and explained.
- [ ] The temperature safety limit is enforced with an explanation.
- [ ] Fuel and delivery costs come from published values, never invented rates.
- [ ] Wet grain left undried is warned about before spoilage.

## Core dependencies (out of scope)

- Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules.
- Grain moisture, lot values and storage capacity come from the grain/storage systems.
- Fuel prices are catalog values.
- Power comes from the power system.
