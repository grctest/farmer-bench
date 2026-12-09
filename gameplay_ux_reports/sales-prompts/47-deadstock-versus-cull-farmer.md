# Deadstock versus cull - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/47-deadstock-versus-cull-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Euthanasia, waste collection and cull sale exist, but there is no deadstock card, disposal deadline countdown, compliance state or paired cost-versus-revenue inbox, so the teaching contrast is left to error codes.

## What the prompt asks for

- A sharp distinction: deadstock is a cost and compliance task; a live cull is a sale.
- A visible disposal deadline countdown with consequences.
- Compliance moving from compliant to at-risk to overdue, with a next action.
- No sale offered on a dead animal and no revenue posted for one.
- A clean, separate cull path with its own gates.
- A paired inbox result showing disposal cost and cull revenue on the same day.
- A permanent record of an attempted deadstock sale as an explicit refusal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality event card | partial | partial | no | Generic `alerts`/`deadlines` rows in `journal-panel.tsx`; no animal or cause card |
| Disposal deadline and compliance state | no | no | no | Deadlines tab shows kind, days and amount only |
| Dispose with method and cost | partial | partial | no | `euthanize_livestock` (requires a vet script) and `collect_waste` are specialist/raw tools |
| Explicit refusal of a deadstock sale | no | no | no | No attempt path is offered; nothing records a refusal card |
| Separate cull card | partial | partial | no | `cull_livestock` specialist form; no card or gate display |
| Paired cost/revenue inbox | no | no | no | Inbox holds informational results only; sale results are journal codes |
| Method choice (compost, incinerate, render) | no | no | no | No disposal-method tool or UI |

## Gaps

- There is no deadstock object in the UI: the event, animal tag, cause and day are not shown together.
- The disposal deadline is only a generic deadline row; no countdown, no at-risk or overdue state and no fine explanation.
- Disposal is split across `euthanize_livestock` (vet-signed, pays fee and disposal) and `collect_waste` (`collected: true`), with no method cards or cost comparison.
- No compliance banner with a one-line action per state.
- The two outcomes are not distinguishable in the inbox; the disposal cost and cull revenue are separate journal entries with codes.
- A deadstock sale attempt is impossible to make, so the explicit refusal card the prompt asks for does not exist.
- Culling is a generic tool with no reason, gates or net preview.

## Proposed UX

- **Guided Farm, Herd screen > Deadstock.** A deadstock card per event: tag, species, cause, day, `Dispose within 48 hours` countdown in hours, compliance chip and disposal method cards with cost and turnaround. History of past events sits below.
- **Compliance banner.** Three states with icon, word and color: `Compliant`, `Disposal due in 12 hours`, `Overdue - a fine applies`, each with a one-line action (`Dispose now`).
- **Disposal dialog.** Method choice (compost, incinerate, render where supported), cost, crew, and a confirmation that posts the cost.
- **Separate Cull card** in the same screen, clearly labelled `Sale`, with the cull quote and gates; never shown on a dead animal.
- **Explicit refusal.** If a player opens a sale on a dead animal, a refusal card is posted to the inbox: `This animal is dead and cannot be sold` with `Dispose` as the only action.
- **Paired inbox.** A single day card shows `Deadstock: -$150 disposal` and `Cull sale: +$835` as two labelled rows, one cost and one revenue.

Primary flow: mortality alert -> deadstock card -> dispose -> compliance clears; separately herd -> cull -> sell -> paired inbox card.

## Data and server needs

- Add a `deadstock` projection to `TurnContext`: animal, species, cause, death day, disposal deadline, compliance state, disposal methods with costs, and history.
- Expose disposal duty state from the waste system and any fine amounts from notices.
- Extend `TurnResultView` with a receipt for disposal (method, cost) and cull (quote, net), or capture both in the inbox so the paired card can be built.
- Return the cull quote (`get_cull_quote`) as structured data for the cull card.
- A `dispose` tool with method choice may be needed if `euthanize_livestock` plus `collect_waste` cannot represent compost/incinerate/render; if so it is engine work.

## Accessibility

- Keyboard path from the inbox card to the disposal dialog.
- The countdown is text as well as a bar (`18 hours remaining`).
- Compliance states use icon, word and color.
- Costs show a sign (`-$150`) and are repeated in the journal.
- Reduced motion removes the alert pulse.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Deadstock and cull are distinguishable without reading internal codes.
- [ ] Disposal is the only action on a dead animal; a sale attempt yields an explicit refusal.
- [ ] The countdown and compliance state stay visible until disposal.
- [ ] An overdue disposal posts a fine and the card explains it.
- [ ] A healthy cull can be sold through its own path and settles cash.
- [ ] The two outcomes are visually distinct in the inbox.

## Core dependencies (out of scope)

- Disposal deadlines, compliance penalties and method costs come from the waste/environmental system.
- Disease-control movement restrictions come from the herd-health system.
- Cull pricing and gates come from the livestock engine.
- Rendering contracts and biosecurity infrastructure depend on the building/catalog system.
