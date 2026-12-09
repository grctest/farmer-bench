# Skid loader bucket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-39-skid-loader-bucket.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - buying, mounting, construction work, repair and sale are reachable as generic forms, but the bucket has no distinct identity, loader bay, job card or fuel/wear feedback in the dashboard.

## What the prompt asks for

- The attachment as a real, distinct machine, not a free label on the loader.
- Acquisition: new $1,500, used $750, lease $40-month, instant delivery.
- Mount/switch cost (0.5 h, 8 kph travel) and self-propelled operation.
- Construction work concrete: a bound `construct` order adds 10% structure condition, once per work order.
- Wear, fuel from the loader's 70 L tank at 5 L/h, service, lay-up and resale.
- Condition, hours, attachment state and next action exposed.
- Shop card, loader bay with three attachment slots, attachment detail, construct job card and journal.
- An AI-cockpit trace of the attachment choice, construct order, condition gain and resale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy new/used/lease with distinct prices | partial | partial | no | `buy_machine` / `lease_machine` raw forms; `shop-dialog.tsx` shows no prices or used/lease tabs |
| Mount/switch with 0.5 h and travel | partial | partial | no | `configure_machine` raw form; `attachmentId` has no entity options in `entity-options.ts`, so it can fall back to free text |
| Construct order +10% exactly once | partial | partial | no | `start_work_order` with `operation: construct` is only in "More tools"; no job card or idempotency note |
| Fuel from loader tank, reserve respected | no | partial | no | `refuel` exists; loader fuel level and the 5 L reserve are not projected |
| Condition, hours, attachment state | partial | partial | no | `holdings-card.tsx` shows condition only; `TurnContext.machines` has no hours or attachment |
| Distinct Holdings/NAV row | partial | no | no | Machines appear as rows in Manual Holdings; Guided Farm has no Holdings and NAV is one aggregate number |
| Service / repair / lay-up / sale | partial | partial | no | `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `sell_machine` raw forms |
| Journal condition gain, fuel, wear, cash | no | partial | no | `journal-panel.tsx` shows code/message only |

## Gaps

- The bucket is indistinguishable from any other machine row; there is no attachment slot concept.
- `attachmentId` is an entity key but `buildEntityOptions` maps only `machineId` and aliases, so the picker may say "No attachment records available" even when attachments exist.
- No idempotency or "once per order" feedback on the construct job.
- Loader fuel and reserve are invisible.
- No pre-submit preview of the +10% condition gain.

## Proposed UX

- **Shop card** "Skid loader bucket": 1.8 m width, "Construction", "Delivers immediately", New $1,500 / Used $750 / Lease $40-month as three labelled rows, and "Works with your skid loader".
- **Loader bay** in the machine dossier: base loader plus three attachment slots (bucket, blade, forks), the mounted one highlighted, and a "Switch: 0.5 h · 8 kph travel" pill. Mounting shows what the switch costs in hours.
- **Attachment detail:** condition gauge, engine hours, service due, fuel share from the loader tank, last job and a next-action line ("Mount bucket → Work on structure").
- **Construct job card:** structure name, condition before/after (+10%), work-order id, hours, fuel, and a "once per order" note. After completion it shows the settled result and cannot be replayed for another 10%.
- **Journal:** structure condition gain, fuel used, wear and cash as a numbers block.
- **Refusals** as sentences with a fix: "This job needs the blade" with Switch, "Too wet - wear ×2.5" with Wait or Force, "Attachment grounded - repair first" with Repair.

## Data and server needs

- Project attachment state into `TurnContext.machines`: mounted attachment id, hours, fuel share, service due, laid-up state, condition. `observation.ts` currently sends only id, name, condition, out-of-service and repair days.
- Add attachment ids to `entity-options.ts` (`attachmentId`, `implementId`) using machine records.
- Project loader tank level and the reserve threshold for the fuel warning.
- Add numeric `details` to `TurnResultView` for condition gain, fuel and wear.
- Project construct work orders with their bound machine and structure.

## Accessibility

- Keyboard: attachment picker, structure picker, confirm; focus trapped in the dialog.
- Condition and fuel have text values; units m, h, L, %, $.
- Status uses icon plus text; screen-reader labels on the condition gauge.
- Reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the bucket without JSON.
- [ ] The bucket is distinct from the loader and appears separately in NAV.
- [ ] The three prices are labelled new/used/lease.
- [ ] A construct order changes structure condition by 10% exactly once.
- [ ] Fuel comes from the loader tank and the reserve is respected.

## Core dependencies (out of scope)

- Construction condition gain and wear math live in the engine.
- Configure-before-bind may currently be refused; that is a core workflow dependency.
- The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones.
