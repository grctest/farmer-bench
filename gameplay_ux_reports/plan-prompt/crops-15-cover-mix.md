# Cover crop mixes (crimson clover / rye / radish) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-15-cover-mix.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - a cover can be seeded, grazed and terminated through generic actions, but the biomass meter, blend picker, Soil Service receipt and next-crop effect chips that make the payoff legible are absent.

## What the prompt asks for

- Plan covers as part of a rotation, never as a cash crop, and explain that there is no elevator sale.
- Choose a blend (rye, crimson clover, oilseed radish), a seed rate and an interseed date.
- Time termination or grazing to spring biomass.
- Watch biomass and nitrogen potential grow through autumn, dormancy and regrowth.
- On termination, post an itemized Soil Service receipt: nitrogen, quality, weed suppression and $/ac.
- Carry the effects into the next crop as visible chips.
- Graze with a herd, and block grazing with a reason and a link when no herd exists.
- Recover from failed establishment and late termination with explained consequences.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed a cover (interseed) | yes | yes | partial | `plant_field` with the `cover_mix` crop (`src/_astro/src/game/action-catalog.ts:42-52`) |
| Graze the cover | partial | partial | no | `graze_cover_crop` appears only as a specialist tool in "More chores" (`action-catalog.ts:624-640`) |
| Terminate the cover | yes | yes | partial | `terminate_crop` action (`action-catalog.ts:111-119`) |
| Blend picker with soil goals | no | partial | no | Generic crop enum in `action-dialog.tsx`; no goal selector or species roles |
| Biomass meter and N-credit potential | no | no | no | No projection of cover biomass into `TurnContext` or `view-model.ts` |
| Soil Service receipt | no | partial | no | Only raw tool-result text in the inbox (`journal-panel.tsx#InboxTab`) |
| Next-crop effect chips | no | no | no | No "from your cover" label anywhere in `src/_astro` |
| "No sale path" explanation | no | no | no | `sell_product` is offered generically with no cover-specific copy |
| Late-termination tradeoff preview | no | partial | no | `PreviewResults` shows changed sections, not a named tradeoff |

## Gaps

- No cover card: `farm-board.tsx` and `selected-entity.tsx` show a crop id and stage only; there is no biomass, species, termination window or "not a cash crop" banner.
- The blend decision is a single crop dropdown in `action-dialog.tsx`; species roles, seed rate and soil-goal tradeoffs are not represented.
- Termination is a bare action. `preview-results.tsx` cannot express "terminate now: X lb N banked vs wait 10 days: more biomass, rye seed-set risk".
- The Soil Service receipt has no home. Inbox entries are plain text key/value dumps (`manager.ts#describeData`), not an itemized card with destination labels.
- Nothing carries effects to the next crop card; `view-model.ts` has no cover-credit field and `suggestions.ts` never mentions covers.
- `sell_product` remains available for stored cover residue with no explanation that a cover has no market value.

## Proposed UX

- **Cover field card** (in `SelectedEntity`): species chips, a biomass bar with its numeric value, nitrogen-credit potential, termination window and a persistent banner "No elevator sale - this crop feeds the next one."
- **Blend picker sheet**: each species with role and seed rate, plus a soil-goal selector ("I need nitrogen", "I need weed suppression", "I need compaction relief") that explains the tradeoffs and writes the blend/rate into the planting form.
- **Termination planner**: date, biomass, expected nitrogen credit, rye seed-set risk and a conflict check against the next crop's planting date, with the early-vs-late comparison before confirmation.
- **Soil Service receipt card** in the inbox: one line per effect with icon, value and "lands on: next crop / soil pool" destination.
- **Next-crop planner**: carried effects as chips on the following crop card, labelled "from your cover".
- Primary flow: cover card -> Seed cover (blend + goal + date) -> biomass grows on the card -> Terminate (tradeoff preview) -> receipt posts -> next crop card gains chips -> plant the cash crop.

## Data and server needs

- Project the cover stand's biomass, species and nitrogen-credit range into `TurnContext.fields` in `src/_elysia/app/src/sessions/observation.ts`; type it in `src/_elysia/app/src/protocol.ts` as a `FieldView` (today fields are `unknown[]`).
- Add a `soilService` record (effects, amounts, destination crop/season) to the protocol, sourced from the termination result; the inbox `details` already carries primitive result fields (`manager.ts#primitiveDetails`) and can be extended.
- Reuse `POST /api/sessions/:sessionId/preview` for the early-vs-late comparison by returning named details from `graze_cover_crop`/`terminate_crop` previews.
- Surface the herd requirement on the `graze_cover_crop` action from `TurnContext.herds` (already present) and link to the herd panel rather than a dead button.
- Keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- The biomass bar always prints its text value; color is never the only signal.
- Full keyboard path through blend picker, date, confirm and receipt; the receipt reads line by line with a labelled list.
- Effect icons carry text labels; reduced motion removes the growth animation but keeps numeric changes.
- Units are explicit (lb N/ac, %, $/ac) and set in tabular figures.

## Acceptance criteria

- [ ] A student can explain what a cover earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI offers a Sell action for a cover lot without the "no elevator sale" explanation.
- [ ] Early-versus-late termination tradeoffs are previewed before confirmation.
- [ ] Grazing is discoverable when a herd exists and disabled with a reason when it does not.
- [ ] The next crop visibly shows the effects it inherited.
- [ ] The flow is completable with a keyboard only.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly.
- Grazing needs herd interaction; a no-herd persona cannot use it.
- Residue decay and the per-field-year service-credit watermark are engine bookkeeping the UI can only display.
