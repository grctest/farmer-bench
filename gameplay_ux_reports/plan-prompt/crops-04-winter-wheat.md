# Winter wheat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-04-winter-wheat.md` against the current FarmBench dashboard.

## Verdict

Needs core work - the generic plant/top-dress/spray/harvest/sell chores exist, but the dashboard has no cross-year carry-over recap, no field stand history and no vernalization or Feekes views, so the two-year commitment that defines this crop cannot be represented.

## What the prompt asks for

- Teach the two special facts: winter wheat must overwinter to vernalize, and its harvest belongs to the next year.
- Make the long commitment visible and safe: what is in the ground, what it has cost so far and when it pays back.
- Turn the Day-365 boundary into a clear transition with a carry-over recap, not a silent reset.
- Show the Fusarium spray window at heading as a timed decision.
- Give straw its own visible lot instead of letting it vanish.
- Provide a two-year commitment banner with a cash-flow split, a vernalization meter, a Feekes growth strip, a year-boundary recap card, dormant-state Field card, harvest panel with sprout/DON warnings, a straw lot card and a DON-aware market desk.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the winter wheat guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`); Records is an id list (`records-dialog.tsx`) |
| Plant in autumn with a two-year warning | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); the Aug 25 - Oct 5 window and two-year commitment are not rendered |
| Vernalization progress meter | no | no | no | No vernalization field in `TurnContext` (`protocol.ts:647-671`); field records are raw and untyped |
| Feekes growth strip with spray window | no | no | no | Stage is a single string on the field tile (`view-model.ts:72-88`) |
| Year-boundary recap card | no | no | no | `day_advanced` / phase events refresh the session (`GameScreen.tsx:85-95`) but there is no recap, carried-cost view or modal |
| Field survives the boundary with history | partial | partial | no | The map re-renders fields from the new context; there is no stand history or "carried into next year" tag |
| Harvest moisture, sprout damage and DON | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`); no DON or sprout fields in the UI |
| Separate straw lot | no | no | no | No straw entity in `TurnContext.records` or inventory projection (`observation.ts:113-148`) |
| Market desk with DON/protein/test-weight notes | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`) |

## Gaps

- The season rollover has no recap: the player can only infer that the crop is still growing from the field tile after the day counter resets.
- No cost-to-date or expected harvest view exists for a field, so the two-year cash-flow split is invisible.
- Vernalization and Feekes information are not projected, and the Field card has no dormant state, winterkill or frost-heave risk.
- No straw lot and no DON/sprout grading on the lot or market side.
- The harvest panel does not preview the 18-23% band, the 16% severe gate or the wet-year sprout risk.

## Proposed UX

- **Two-year commitment banner** on the Field card and planting dialog: "Planted this autumn, harvested next July. Costs now, revenue next year", with a compact cash-flow strip.
- **Vernalization panel**: a cold-hours meter with three states (needs more cold, satisfied, at risk after a warm winter) and a plain explanation of what happens if unmet.
- **Feekes growth strip**: named stages from emergence through dormancy, stem elongation, boot, heading, anthesis and grain fill, with the Fusarium window highlighted at heading.
- **Year-boundary recap card**: on rollover, an inbox/modal listing winter wheat still growing, accumulated cost, expected harvest window and what happens next; dismissible, and revisitible from the journal.
- **Field card**: dormant-state copy, winterkill/frost-heave risk, vernalization progress, spring stress chips and harvest readiness.
- **Harvest panel**: moisture against the 18-23% band, 16% severe gate, sprout-damage warning, DON estimate and a straw toggle.
- **Straw lot card**: quantity, channel and price, separate from grain.
- Primary flow: autumn plan board → plant with two-year preview → dormancy card → boundary recap → spring top-dress → heading spray window → harvest → straw/grain lots → store/sell.

## Data and server needs

- `TurnContext`: per-field crop history across years, accumulated cost, vernalization cold hours and state, Feekes stage, DON/sprout risk, straw lot, and a season-boundary recap payload.
- `SessionView` / protocol: `YearBoundaryRecapView`, `VernalizationView`, `FeekesStageView`, `StrawLotView`, `GrainGradeView` with DON.
- Routes: `GET /api/sessions/:id/season-boundary`, `GET /api/sessions/:id/fields/:fieldId/history`, `GET /api/sessions/:id/storage`.
- Redactions: `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`); `records.ts` skips evidence and climate (`records.ts:15-29`), so carried cost must come from a curated projection rather than the ledger.

## Accessibility

- The two-year timeline has a text summary and a table alternative.
- The vernalization meter uses a label and a number, not only color.
- Year-boundary recaps are announced to screen readers and can be revisited from the journal.
- Dormant-state visuals respect reduced motion and stay readable in high contrast.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that winter wheat harvests in the next year.
- [ ] The year-boundary recap shows the growing field, its cost so far and its expected harvest.
- [ ] The Field card survives the boundary with stand, stage and history intact.
- [ ] Vernalization appears as a meter with a plain-language failure explanation.
- [ ] Straw and grain appear as separate lots and separate ledger lines.

## Core dependencies (out of scope)

- Vernalization gating and cross-year stand persistence in the engine.
- `year_offset` harvest scheduling and Day-365 save semantics.
- The Fusarium/DON disease model and straw byproduct registration.
- The grain-handling profile and market pricing.
