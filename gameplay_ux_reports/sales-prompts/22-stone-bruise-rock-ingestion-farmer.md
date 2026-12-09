# Stones, bruising and rock ingestion - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Scout, harvest and machine condition already exist in Guided Farm and the field observation already carries stone load and bruise-risk figures, but nothing displays them and there is no harvest preview, downtime banner or bruise-dockage line.

## What the prompt asks for

- A field stone-risk badge with a low/medium/high scale, a plain "what this means" sentence and a map tint.
- A harvest preview with expected bruise dockage, rock-strike chance, machine wear and a "protect" toggle.
- Mitigations with their cost and expected reduction: scout first, slower pass, rock trap, skilled operator.
- A root-crop lot card with bruise percentage, dockage in cents per unit and a net estimate.
- A machinery downtime banner that lists dependent work orders and offers repair or rental.
- A rock-strike event with a real repair bill and downtime, plus a recovery path.
- Warnings for stony ground at speed, missing rock trap, repair-shop wait and high dockage.
- A post-harvest learning recap comparing a clean field.
- Journal/inbox results linking to the field, lot and machine.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stone-risk badge and map tint | no | no | no | `TurnContext.fields` carries raw field observations including `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` (`src/farmbench/engine/observe.ts:863`), but `buildFarmView`/`SelectedEntity` show only crop, stage and acres |
| Harvest preview with dockage and strike risk | partial | partial | no | `Preview` in `ActionDialog` returns generic `PreviewResult` code/sections/details (`src/_astro/src/components/play/preview-results.tsx`); no stone-specific lines |
| Mitigations with cost/reduction | partial | partial | no | Scout and harvest actions exist (`scout_field`, `harvest_field` in `src/_astro/src/game/action-catalog.ts`); rock-trap upgrade and speed choice have no Guided verbs |
| Root-crop lot with bruise and dockage | no | no | no | Holdings inventory aggregates product, quantity and value (`holdings-card.tsx`); no bruise score or dockage |
| Machinery downtime banner with blocked orders | partial | partial | no | Holdings shows `cond X%` and `down` plus a `repair_machine` shortcut (`holdings-card.tsx`); work orders are listed separately in Manual with no dependency link |
| Strike event with repair bill and downtime | no | partial | no | Repair is a generic tool form; the inbox text is the only event record (`InboxEntryView.text`) |
| Journal/inbox links to field, lot, machine | no | no | no | `JournalPanel` shows text and deadline amounts without entity links |

## Gaps

- Stone fields are already in the context; the gap is purely frontend in `src/_astro/src/game/view-model.ts` and `selected-entity.tsx`.
- There is no harvest preview that shows expected dockage or strike chance; `ActionDialog` only renders the generic preview list.
- The Guided action catalog has no "fit rock trap", "harvest slowly" or "hire operator" mitigation, and no root-crop sale panel.
- Machine downtime and blocked work orders are not joined: `context.machines` has `outOfService`/`repairTimeDays`, `context.workOrders` is a separate list.
- The journal has no event card format for a strike, and no link from an entry to the affected entities.

## Proposed UX

- **Field stone card** (Guided, `SelectedEntity` for a field): a three-step scale `Low / Medium / High` with text, the risk percentage and one sentence (`Stony ground: expect root bruising at harvest`). The farm-board field tile gets a hatch tint plus a `stone` glyph, not colour alone.
- **Harvest preview** (inside `ActionDialog` for Harvest): `Expected bruise dockage 3-6%`, `Rock-strike chance 8%`, `Harvester wear +2%`, and a `Protect the machine` section with toggles for slower pass, rock trap and skilled operator. Each toggle shows cost and the expected reduction (`Slow pass: +1 day, dockage -2%`).
- **Rock-strike event card** (journal turns tab): `Harvester hit rock in Field 4 - repair $2,400, down 3 days`, with `Repair now`, `Rent replacement`, and a list of blocked work orders.
- **Root-crop lot card**: product, quantity, bruise percentage, `Dockage $0.18/bu` and a net estimate; selling opens the normal sale dialog with the dockage line shown before confirmation.
- **Learning recap** after the first stony harvest: `A clean field would have paid $1,240 more`.
- **Primary flow**: field -> read stone risk -> Scout (optional) -> Harvest -> read preview -> choose protection -> confirm -> strike or bruised lot -> repair/sell.

## Data and server needs

- Surface the existing `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` in the field tile and detail card (no protocol change needed; `TurnContext.fields` is already raw).
- Add engine preview lines for harvest (bruise dockage range, strike chance, wear) to `PreviewResult.details` or a structured preview payload.
- Join machine downtime to dependent work orders, either in `buildTurnContext` (`src/_elysia/app/src/sessions/observation.ts`) or in a frontend selector over `machines` + `workOrders`.
- Expose lot-level bruise/dockage fields in the sale quote (`sales.saleableLots` already has `dockagePct`, `crackedGrainPct`, `netQuoteCentsPerUnit` in `observe.ts`).
- Keep the strike event structured in the inbox `details` (field, machine, repairCents, downtimeDays) instead of prose only.

## Accessibility

- Stone risk uses three labelled shapes with text, never colour alone; map tints are paired with a glyph.
- Dockage shows as both a percentage and a money amount with units.
- The strike event has a text summary; reduced motion skips the shake animation.
- Numbers use tabular figures; the harvest preview is readable as a list, not only a grid.
- Keyboard path: farm map -> field -> Scout/Harvest -> confirm.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Stone risk is visible before harvest and explained in one plain sentence.
- [ ] The harvest preview shows expected bruise dockage and rock-strike risk before commitment.
- [ ] A rock strike produces a real repair cost and downtime that blocks listed work orders.
- [ ] A mitigation shows its cost and expected reduction before it is applied.
- [ ] The player can always see which field and machine caused a loss.

## Core dependencies (out of scope)

- Stone distribution, rock-strike probability, bruise sensitivity and repair costs are engine calibration.
- Soil maps and field conditions come from the environmental and crops systems.
- Machine wear and downtime scheduling are machinery-system rules; the UI only presents them.
