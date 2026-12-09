# Barn and machine shed - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-36-barn-and-machine-shed.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - build, house, lay-up, repair, protect and sell tools exist, but structures have no cards or detail views, so capacity, storm caps, flood exposure and failure consequences are never shown.

## What the prompt asks for

- Both structures as real places with capacity, condition, damage and resale.
- The barn taught as animal housing and the shed as machine protection.
- Failure consequential: a failed barn loses 20 head of housing; a broken shed exposes machines.
- The storm cap (40%) and flood exposure (15%) shown honestly.
- Repair as a real, partial, paid process that clears storm damage only at full condition.
- Sale/disposal at true condition.
- Farmstead structure cards, barn and shed detail, repair dialog, storm/protection panel, sale dialog.
- An AI-cockpit trace of build, stock, lay-up, storm damage, repair and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build barn/shed and see it in Holdings | partial | partial | no | `build_structure` specialist form; `housings` tiles appear on the farm board with capacity only (`view-model.ts`) |
| House animals with capacity bar | partial | partial | no | `create_housing` / housing tools; farm board building tile shows capacity, no used/limit bar |
| Lay up / draw machine | partial | partial | no | `lay_up_machine` / `draw_machine_from_layup` raw forms; no shed machine list |
| Storm damage, 40% cap, flood exposure 15% | no | no | no | No structure condition/damage projection in `TurnContext`; alerts only describe events in prose |
| Partial versus full repair | partial | partial | no | `repair_structure` raw form; no quote comparison or "clears at 100%" note |
| Protect from flood | partial | partial | no | `protect_flood_assets` raw form; no exposure number or projected damage |
| Sell at true condition | partial | partial | no | `sell_structure` raw form; no condition-based price preview |
| Journal of damage/repair results | no | partial | no | `journal-panel.tsx` shows code/message only |

## Gaps

- No structure identity beyond a farm-board tile: `housings` carries id, name and capacity (`observation.ts`), and `records.ts` lists structures with limited detail.
- Storm damage %, flood exposure, resale value and status chip are not projected, so the "40% cap / 15% exposure" teaching cannot be displayed.
- The barn-failure consequence (-20 head) is not shown anywhere before it happens.
- Repair has no partial/full comparison, so a student cannot see that storm damage survives a partial repair.
- No machine list per shed; lay-up is a form with a structure id.

## Proposed UX

- **Farmstead structures card** (Guided Farm right rail, and Manual Holdings): two cards with name, square footage, condition bar, storm damage %, flood exposure, capacity used, resale value and a status chip (Good / Damaged / Failed).
- **Barn detail drawer.** Housing capacity bar (head used / total), list of herds housed, and a prominent consequence note: "If this barn fails: -20 head housing." Actions: House, Repair, Protect, Sell.
- **Shed detail drawer.** Stored machines with lay-up dates, cover status and each machine's condition trend while stored. Actions: Lay up, Draw, Repair, Protect, Sell.
- **Repair dialog.** Partial versus full: cost, days, and a note "Storm damage clears only at 100% condition" with the before/after condition bar.
- **Storm panel.** Forecast, exposure, protection cost, and projected damage with and without protection.
- **Sale dialog.** Condition-based price, fees, and what happens to stored animals/machines (they must be moved first or the sale explains the outcome).
- **Overstock and failure warnings** as sentences with a fix: "Barn holds 40 head - you tried to house 48."

## Data and server needs

- Project structures into `TurnContext`: id, kind, square footage, capacity, used, condition, stormDamagePct, floodExposurePct, resaleCents, status. The observation holds structure state; `protocol.md` has no structure view beyond `housings`.
- Project the machine-to-shed linkage for laid-up machines.
- Add a `structures` view to `protocol.ts` and include barn/shed in `records.ts` detail keys.
- Add structured `details` to `TurnResultView` for damage, repair cost and resale proceeds.
- Surface the storm forecast from `weather.days` in the storm panel.

## Accessibility

- Keyboard: capacity steppers, repair options, sale dialog; focus trapped and restored.
- Condition and damage shown as text plus bar; units sq ft, head, %, $, days.
- Alerts are sentences, not colour-only; screen-reader labels on capacity and damage bars.
- Reduced motion on storm effects.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, house, lay up, repair and sell without JSON.
- [ ] Barn and shed are distinct assets with distinct roles.
- [ ] The 20-head failure loss is visible and consequential.
- [ ] Storm damage respects the 40% cap and flood exposure the 15% level.
- [ ] Partial repair is honest; storm damage clears only at full condition.

## Core dependencies (out of scope)

- Storm/flood damage math and structure failure rules live in the engine.
- The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
