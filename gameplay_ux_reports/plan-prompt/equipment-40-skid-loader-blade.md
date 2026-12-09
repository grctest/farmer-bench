# Skid loader blade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-40-skid-loader-blade.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the blade is purchasable and usable through the machinery tools, but nothing in the dashboard distinguishes it from the loader or the other attachments, and no job or wear feedback is shown.

## What the prompt asks for

- A distinct, purchasable machine: new $1,800, used $900, lease $48-month, instant delivery.
- Mount/switch (0.5 h, 8 kph) and self-propelled operation with the loader.
- Bound `construct` orders that add 10% structure condition, once per order.
- Wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale.
- Condition, hours, attachment state and next action exposed.
- A fair comparison of grading and snow work through the blade.
- Shop card with 2.1 m width ("widest"), "Construction / grading / snow", instant delivery and three labelled prices.
- Loader bay, attachment detail, construct job card and journal.
- An AI-cockpit trace of the blade choice, job, condition gain and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy new/used/lease, instant delivery | partial | partial | no | `buy_machine` / `lease_machine` forms; `shop-dialog.tsx` has no price or delivery display |
| Mount/switch 0.5 h | partial | partial | no | `configure_machine`; `attachmentId` lacks entity options in `entity-options.ts` |
| Construct order +10% once | partial | partial | no | `start_work_order` operation `construct` only in "More tools"; no job card |
| Fuel from loader tank, reserve | no | partial | no | `refuel` exists; loader tank and reserve are not in `TurnContext` |
| Condition/hours/attachment/next action | partial | partial | no | `holdings-card.tsx` shows condition only; no hours or attachment |
| Distinct Holdings/NAV row | partial | no | no | Manual Holdings lists machine rows; no attachment grouping; NAV is aggregate |
| Service/repair/lay-up/settle once | partial | partial | no | Raw forms for `schedule_maintenance`, `repair_machine`, `lay_up_machine` |
| Journal of gain/fuel/wear/cash | no | partial | no | Code/message journal only |

## Gaps

- No attachment identity: the loader bay concept does not exist, and the blade is just another machine id.
- The "widest attachment" comparison (1.8 m bucket vs 2.1 m blade vs 1.2 m forks) is not shown anywhere.
- No weather-aware job preview (wet/frozen site, wear multiplier).
- No idempotency feedback for the construct order.
- Loader fuel and reserve are invisible.

## Proposed UX

- **Shop card** "Skid loader blade": 2.1 m width badge ("widest"), "Construction / grading / snow", "Delivers immediately", New $1,800 / Used $900 / Lease $48-month, "Works with your skid loader".
- **Loader bay** shared by the three attachments: three slots, mounted one highlighted, "Switch: 0.5 h · 8 kph" pill, and a width comparison hint.
- **Attachment detail:** condition, hours, service due, last job, next action.
- **Construct job card:** structure, condition before/after (+10%), hours, fuel and the once-per-order note; after settlement, the actual numbers.
- **Grading/snow action card:** when the prompt's yard verbs exist, offer "Grade the yard" and "Clear snow" with weather-aware warnings; otherwise show only the construct order that the engine supports.
- **Journal** with condition gain, fuel, wear and cash.

## Data and server needs

- Extend the machine projection in `observation.ts` with attachment state, hours, fuel share, service due and laid-up state; extend `protocol.ts`.
- Add attachment aliases to `entity-options.ts` so the mount picker lists real attachments.
- Project loader tank level and reserve threshold.
- Add numeric `details` to `TurnResultView` for condition gain, fuel and wear.
- If yard grading/snow are not engine operations yet, do not invent them; show an honest unavailable state.

## Accessibility

- Keyboard-first pickers and confirms; focus trapped in the dialog.
- Text plus icon status; units m, h, L, %, $.
- Screen-reader labels on the condition gauge; reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the blade without JSON.
- [ ] It is distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled.
- [ ] A construct order adds 10% exactly once.
- [ ] Fuel comes from the loader tank with the reserve respected.

## Core dependencies (out of scope)

- Construction/wear math is engine-side.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
