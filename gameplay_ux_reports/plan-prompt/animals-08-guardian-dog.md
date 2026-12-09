# Guardian dog - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-08-guardian-dog.md` against the current FarmBench dashboard.

## Verdict

Partially supported - guardian dogs exist as a livestock species with a predation-management tool, but there is no dog card, predation panel, walk action or no-sale guard in the UI.

## What the prompt asks for

- Buy up to four guardian dogs, assign a yard/shelter, feed and water them, and walk them daily as a paid chore.
- A Working Dogs card in Holdings and a Dog detail card with dog count of 4, yard status, fed/watered, health, walked-today and "Protection: active / weakened / inactive".
- A predation panel on a guarded herd: pressure level, recent losses, dogs assigned, and a before/after loss chart.
- A compare view "with dogs vs without dogs", clearly labelled as an estimate.
- Treat/rest a sick or injured dog (a sick dog stops protecting) and remove/retire with a disposal cost and **no sale payout**.
- Register predator control to tie a dog's working state to a herd's predation risk.
- Before commitment: purchase price, feed and chore cost, and an estimated avoided-loss range.
- Warnings: dog not walked, unsafe yard in heat/cold, dog sick/injured, predation pressure rising, no herd assigned.
- An identity guard: "Working animal - no saleable products", with **no Sell button anywhere** for a dog and a logged refusal if attempted.
- 4-dog limit enforced with a clear message; tutorial "Walk your dog" -> "See losses fall".
- Chores assignable to crew, no automation replaces the dog, AI cockpit shows herd assignment and measured loss change.
- Keyboard path that never requires map precision-clicking, text+icon protection status, chart alternatives, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy dogs (max 4) | partial | partial | partial | `buy-livestock` -> `buy_livestock` (species `guardian_dog`); the engine enforces the working-dog cap, but the form shows no cap or price |
| Working Dogs card and Dog detail | no | no | no | `farm-board.tsx` renders any herd as a generic tile; `selected-entity.tsx` shows `species · head` |
| Protection status (active/weakened/inactive) | no | no | no | No dog state is rendered; `HerdObservation` has health/welfare only |
| Predation panel with losses before/after | partial | partial | partial | `manage_predation` exists; sheep/other herd observations carry `predationRiskBand`, but no panel renders it |
| Walk dogs daily as a chore | partial | partial | partial | Only whatever action `manage_predation`/`manage_livestock` exposes; no walk verb in `action-catalog.ts` |
| Treat/rest and retire with no payout | partial | partial | partial | Generic treat/sell actions; the Sell livestock target list includes dogs, which is exactly the affordance the prompt forbids |
| Register predator control to a herd | partial | partial | partial | `manage_predation` tool only; no herd linkage UI |
| Before-commit cost vs avoided-loss range | no | no | no | Purchase dialog shows no price or avoided-loss estimate |
| Warnings and enabling actions | partial | partial | no | Journal Alerts tab text only |
| Identity guard and no-sale path | no | no | no | The generic Sell livestock action lists every herd; nothing marks the dog as non-saleable |
| Chores/crew coverage | partial | partial | no | `workforce-panel.tsx` lists workers but not the dog walk |
| AI dog decisions and loss change | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `action-catalog.ts` `sell-livestock` targets every herd from `context.herds`, including `guardian_dog`. The prompt's hard identity guard ("no Sell button anywhere") is actively violated by the generic form.
- `view-model.ts` `herdTiles` keeps only id/species/head; no protection state, walked-today, yard or health is shown.
- `selected-entity.tsx` has no dog card, no predation panel and no walk action.
- `manage_predation` is a specialist tool: in Guided Farm it only appears inside More tools with its tool name badge.
- `suggestions.ts` has no "walk the dogs" nudge; `tutorial.ts` has no dog objective.
- `journal-panel.tsx` cannot show a weekly loss summary or a logged refusal to sell a dog.

## Proposed UX

- **Working Dogs card (Holdings/Animals area):** "Guardian dogs 2 of 4 - walked today - protection active" plus yard, fed/watered and health icons. A dog is a card, never a map target.
- **Dog detail:** count of 4, yard status, fed/watered today, health, walked today, and a protection badge. A footer line reads "Working animal - no saleable products." The action row is Walk, Feed/Water, Treat/Rest, Retire (with disposal cost) - **no Sell**.
- **Predation panel on a guarded herd:** pressure level, recent losses, dogs assigned and a small before/after loss chart with a text summary. The estimate is labelled "estimate" and the baseline is explained.
- **Register control:** a herd picker on the dog card that ties the dog's working state to that herd; shows "Guarding: South pasture".
- **Sell guard:** the livestock sell dialog filters `guardian_dog` out of the target list. If a dog id is entered another way, the UI explains "Guardian dogs have no sale value. They protect herds; they are not inventory." and the refusal is logged non-destructively.
- **Flow:** predation pressure appears on a herd -> dog card -> buy -> assign yard -> register herd -> walk daily -> weekly loss summary -> compare baseline.

## Data and server needs

- Add a `workingDogs` projection: dogs, yard, walkedToday, protection level, assigned herd ids and the 4-dog cap.
- Expose `predationRiskBand` (already in herd observation for some species) plus a loss ledger / before-after baseline. The baseline estimate should be labelled as an estimate.
- Add the walk chore to the work-order projection and to the crew panel coverage.
- Surface the working-dog cap and purchase price from the catalog.
- Ensure the sell tool returns a clear non-saleable code for dogs and that the client maps it to the identity-guard copy.
- Project refuge/shelter exposure (heat/cold) from existing shelter fields.

## Accessibility

- Keyboard path herd -> dog card -> walk; the dog is never a precision map click.
- Protection status is text + icon, not color alone.
- The before/after chart has a text summary and a data table.
- Reduced motion disables the dog-walk animation.
- Tone is warm but not anthropomorphic in ways that mislead about mechanics.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No UI path offers to sell a guardian dog or lists it as a product.
- [ ] The predation panel shows measured losses with dogs versus a labelled baseline.
- [ ] An unwalked, sick or dead dog visibly weakens protection.
- [ ] The 4-dog limit is enforced with a clear message.
- [ ] Yard exposure in heat/cold is surfaced with an action.

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.
