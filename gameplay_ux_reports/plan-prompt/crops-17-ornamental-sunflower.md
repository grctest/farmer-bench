# Ornamental/sunflower cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-17-ornamental-sunflower.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the ornamental sunflower exists as a flower crop and can be planted, cut and sold generically, but the hive card, bloom-gated cut review, grade inspector and stem/bunch units the prompt insists on have no dashboard representation.

## What the prompt asks for

- Grow a cut-stem sunflower crop that is clearly distinct from oilseed sunflower everywhere it appears.
- Arrange pollination (a hired hive) at bloom as a real input that improves stem and bloom quality.
- Warn about bee hazard before spraying at bloom.
- Cut at the bloom stage, grade bunches a/b/c/cull and keep them cool.
- Sell in stems and bunches only - never bushels or pounds.
- Show shared disease/rotation pressure with sunflower and dry bean at plan time.
- Explain poor pollination ("fewer visits, shorter stems") with the hive as the next action.
- Attribute rain/wind/heat damage on the lot and provide salvage paths.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant, cut and sell the crop | yes | yes | partial | Generic crop and market actions (`src/_astro/src/game/action-catalog.ts`) |
| Clear cut-flower vs oilseed label | partial | partial | no | Crop ids appear raw in `farm-board.tsx` and `records-dialog.tsx`; no human label anywhere |
| Pollination/hive arrangement | partial | partial | no | Apiary tools such as `assess_hive_siting` exist only as specialist forms; no hive card |
| Bee-hazard spray warning | no | no | no | `spray_field` dialog in `action-dialog.tsx` has no bee warning |
| Bloom-stage cut gate with reason | partial | partial | no | Server gate returns a code explained by `language.ts#explainCode`, not a field-card reason |
| Grade inspector and cooler | no | partial | no | Grade text may appear in the inbox; no inspector or cooler |
| Stems/bunches units | partial | partial | no | Inventory shows raw product units (`holdings-card.tsx`) |
| Rotation/shared disease warning | no | no | no | Prior crop history is not projected; no warning chip |

## Gaps

- The ornamental and oilseed crops are only distinguishable by raw ids. `farm-board.tsx` renders the crop id, and `records-dialog.tsx` lists ids with no "cut flowers, not seed oil" label.
- Hive arrangement is not a first-class action: there is no Hive card, density/cost input, expected stem/bloom lift or "place before bloom" deadline.
- The spray form is generic; no bee-hazard notice is shown even when hives are present.
- The cut action has no bunch estimate, grade range, stem-length outlook or cooler check.
- Grades and cooler handling are invisible, and nothing guarantees that quantities read as stems or bunches.
- Rotation pressure is not surfaced at plan time even though prior crop history exists in field state.

## Proposed UX

- **Field card** labelled "Ornamental sunflowers - cut flowers, not seed oil", with a bloom meter, stem-quality stars, a pollination chip ("Hive nearby" / "No hive"), and water/nitrogen stress chips.
- **Hive card**: cost, density, expected stem/bloom lift and a "place before bloom" deadline, with Arrange hive as the primary verb.
- **Spray dialog bee warning**: when hives are present, an icon + text hazard with "spray at dusk" and "skip" options.
- **Cut review**: bunch estimate, grade range, stem length, rain/wind risk and cooler check.
- **Grade inspector and cooler cards** shared with the cut-flowers flow (`crops-16`), plus a florist buyer panel with per-grade prices.
- **Rotation warning chip** on the next-crop planner: shared Sclerotinia pressure with sunflower and dry bean.
- Primary flow: plant -> field card shows "No hive" -> arrange hive -> bloom -> Cut review -> grade -> cool -> sell -> next block plan with the rotation warning.

## Data and server needs

- Project `flowerCutting` and pollination state (apiary/hive presence and effect) into `TurnContext.fields`/`herds` in `src/_elysia/app/src/sessions/observation.ts`; add typed views to `src/_elysia/app/src/protocol.ts`.
- Expose `priorCropHistory` or a rotation-group summary from field state so the plan-time warning can be rendered; `src/farmbench/engine/field-history.ts#cropHistorySequence` already defines the sequence.
- Surface stem/bunch lots with grade and cooler history from `state.inventory`, and label units explicitly in the inventory projection.
- Reuse `POST /api/sessions/:sessionId/preview` for hive and cut previews with named details (stem/bloom lift, bunch estimate).
- Keep seed redaction in the observation projection.

## Accessibility

- Bloom and stem quality show numbers and words, not just icons.
- Bee-hazard warnings are announced and shown as icon + text.
- Keyboard path through hive, spray, cut, grade, cool and sell.
- Units are always spelled out; reduced motion keeps the bloom meter readable.

## Acceptance criteria

- [ ] The crop is clearly labelled as cut flowers, distinct from oilseed sunflower, everywhere it appears.
- [ ] Pollination has a visible, explained effect on stem or bloom quality.
- [ ] All quantities are in stems or bunches, never bushels or pounds.
- [ ] Cutting is gated on the bloom stage and the reason for a block is shown.
- [ ] Cooler capacity and freshness are visible before and after a cut.
- [ ] Grades and prices are inspectable before sale.
- [ ] Keyboard-only play completes the loop.

## Core dependencies (out of scope)

- A distinct crop id, stem/bunch unit and florist grades must exist in the catalog and server.
- The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices.
- The cooler asset, bunch capacity and nightly stem decay are server-side systems.
- The shared pathogen/rotation group with sunflower and dry bean must be exposed at plan time.
