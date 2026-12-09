# Skid loader pallet forks - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-41-skid-loader-forks.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the forks can be bought, mounted and used for construction through generic forms, but the dashboard offers no attachment identity, material-handling verb, loader bay or wear feedback.

## What the prompt asks for

- A distinct machine: new $1,650, used $825, lease $44-month, instant delivery.
- Mount/switch (0.5 h, 8 kph) and self-propelled operation.
- Bound `construct` orders that add 10% structure condition, once per order.
- Wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale.
- Condition, hours, attachment state and next action exposed.
- Material handling as the forks' signature work.
- A shop card (1.2 m narrow, "Material handling / construction"), loader bay, attachment detail, construct job card and journal.
- An AI-cockpit trace of the forks chosen, materials moved, condition gain and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy new/used/lease | partial | partial | no | `buy_machine` / `lease_machine` forms; no price or used/lease rows in `shop-dialog.tsx` |
| Mount/switch 0.5 h | partial | partial | no | `configure_machine`; `attachmentId` has no options from `entity-options.ts` |
| Material handling action | no | partial | no | No dedicated material-handling tool in the catalog surfaced for this flow; only generic work orders |
| Construct +10% once | partial | partial | no | `start_work_order` operation `construct` in "More tools"; no job card |
| Fuel/wear/service/lay-up | partial | partial | no | Raw forms; tank and reserve not projected |
| Distinct Holdings/NAV | partial | no | no | Generic machine rows; aggregate NAV |
| Journal with result numbers | no | partial | no | Code/message only |

## Gaps

- No attachment distinction or width comparison (forks 1.2 m vs blade 2.1 m vs bucket 1.8 m).
- The "materials moved" outcome is not modeled as a readable result; the player sees only a tool code.
- `attachmentId` may render as free text because `buildEntityOptions` does not map it.
- Loader fuel and reserve are invisible; no condition-hours-service view.

## Proposed UX

- **Shop card** "Skid loader pallet forks": 1.2 m narrow badge, "Material handling / construction", "Delivers immediately", New $1,650 / Used $825 / Lease $44-month.
- **Loader bay** with three slots and a switch pill; the forks slot shows "narrow - best for pallets and crates".
- **Attachment detail:** condition, hours, service due, last job, next action.
- **Material-handling card** when the engine supports it: pick a material lot, a destination, and a preview of the moved quantity; otherwise an honest "Not available yet - use construct orders" state.
- **Construct job card:** structure, condition before/after (+10%), hours, fuel and the once-per-order note.
- **Journal:** condition gain, fuel, wear and cash.

## Data and server needs

- Project attachment state (mounted attachment, hours, fuel share, service due, laid-up) into `TurnContext.machines`.
- Add attachment aliases to `entity-options.ts`.
- Project loader fuel and reserve.
- Add numeric `details` to `TurnResultView`.
- If material handling has no engine operation, do not fabricate one; surface the unavailable state from the tool catalog.

## Accessibility

- Keyboard-first pickers and confirms; focus trapped.
- Text plus icon status; units m, h, L, %, $.
- Screen-reader labels; reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the forks without JSON.
- [ ] They are distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled.
- [ ] A construct order adds 10% exactly once.
- [ ] Fuel comes from the loader tank with the reserve respected.

## Core dependencies (out of scope)

- Construction/wear math is engine-side.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
