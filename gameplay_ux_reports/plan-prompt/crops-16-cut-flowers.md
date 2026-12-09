# Cut flowers (repeat-cut bouquet flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-16-cut-flowers.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - cut flowers can be planted, cut and sold through generic crop and market forms, but the four-cut counter, cooler, grade inspector and bunch sale workflow that define the prompt are not represented.

## What the prompt asks for

- Plan four cuttings per season and manage regrowth after each cut.
- Cut at the flowering stage, with feedback for too early (short stems) and too late (faded/seeding).
- Grade bunches a/b/c/cull and explain what each grade earns.
- Move bunches into a cold chain quickly, with temperature and humidity in range.
- Attribute warm-cooler losses instead of hiding them, and keep decay salvageable.
- Sell through florist orders or the market with per-grade prices.
- Block a cut when the cooler is full and offer "free space or cull first".
- Show the four-cut counter and the next bloom estimate after every cut.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant, cut and sell flowers | yes | yes | partial | Generic `plant_field` / `harvest_field` / market tools in `src/_astro/src/game/action-catalog.ts` |
| Four-cut counter and bloom meter | no | no | no | `flowerCutting` (cutsThisYear, expectedCutsPerYear, gddToNextCut) is observed at `src/farmbench/engine/observe-views.ts:1998-2010` but not projected |
| Cut review with cooler-space check | no | partial | no | `action-dialog.tsx` shows schema fields only; no cooler check |
| Grade inspector (a/b/c/cull) | no | partial | no | Grade text can appear in inbox details (`journal-panel.tsx`); no inspector |
| Cooler capacity, temperature, freshness | no | no | no | No flower cooler surface in `src/_astro`; the only cooler mechanics are the dairy bulk-tank service in `src/farmbench/tools/registry/animal-care.ts` |
| Bunch units and florist orders | partial | partial | no | Inventory rows show raw units (`holdings-card.tsx`); `hold_flowers` and `settle_florist_demand` exist only as generic specialist forms |
| Warm-cooler loss attribution | no | no | no | No nightly cooler report or loss line |
| Cull handling | partial | partial | no | Disposal tools exist server-side but the UI does not explain them |

## Gaps

- `view-model.ts#fieldTiles` drops the flower-cut state; the field tile cannot show "Cut 2 of 4" or a bloom percentage.
- `action-dialog.tsx` has no cut review: bunch estimate, predicted grade mix, cooler space and weather risk are missing before confirmation.
- There is no cooler component at all. Capacity, temperature, humidity, shelves and freshness have no home in `src/_astro`.
- Grades are not a first-class control: no lot drawer, no grade badges with words, no per-grade price table.
- Florist orders are buried in the More Tools index as a raw tool; the inbox does not group them or show contract terms.
- A blocked cut returns a server code explained by `explainCode` in `language.ts`, not an actionable "Free space or cull first" panel.
- Cull lots can be sold through the generic market form with no explanation that they earn little or nothing.

## Proposed UX

- **Cut-flowers field card**: four cut-progress dots, bloom meter with percentage and stage name, stem-length outlook, days to next cut and stand health.
- **Cut review dialog**: bunch estimate, predicted grade mix, cooler-space check (with a link to the cooler when short), crew hours and cutter, weather risk, then Confirm.
- **Mandatory "Cool now" step** after cutting: a countdown on the bunch lot and an immediate freshness penalty if delayed.
- **Cooler card**: bunch capacity, temperature/humidity gauge, shelves by lot with days held and a freshness bar; warm shelves carry a text warning.
- **Grade inspector**: stems, bloom condition and defects with a picture/description per grade, and a/b/c/cull controls on the lot drawer.
- **Florist orders panel**: standing orders, price per bunch by grade, contract terms and a sell action.
- **Nightly cooler report** in the journal that attributes lost grade to the cooler.
- Primary flow: field card -> Cut (review + cooler check) -> Cool now -> grade lot -> hold or sell -> next flush appears on the card.

## Data and server needs

- Project `flowerCutting` (`cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, stage) into `TurnContext.fields` in `src/_elysia/app/src/sessions/observation.ts`; add a typed `FlowerStandView` to `src/_elysia/app/src/protocol.ts`.
- Add a `cooler` projection (capacity in bunches, temperature, humidity, lots with held days and freshness) or, at minimum, expose cooler lots through `EntityRecordView` and the inventory projection.
- Surface bunch lots with grade, cooler history and price from `state.inventory`; the `get_flower_enterprise_budget` tool already returns budget and demand headroom and should feed a card rather than an inbox dump.
- `POST /api/sessions/:sessionId/preview` should return named cut-review details (bunch estimate, grade range, cooler space) so the dialog can show them before commitment.
- Keep seed redaction; do not expose the seed behind the bloom or demand numbers.

## Accessibility

- Bloom meter shows a text percentage and stage name; grade badges pair letters with words ("A - premium") and a shape, not color alone.
- Cooler temperature is announced on focus and in the nightly summary.
- Keyboard path through cut, grade, cool and sell; `useFocusTrap` handles the dialogs.
- Reduced motion stops bloom animations but keeps values; numbers are tabular with explicit units.

## Acceptance criteria

- [ ] A student can cut, grade, cool and sell bunches without reading JSON or a tool name.
- [ ] Cooler capacity is checked before a cut is confirmed.
- [ ] Every bunch lot shows grade, cooler history and price before sale.
- [ ] The four-cut counter and regrowth are visible after each cut.
- [ ] Cull handling is clear and never pays cash.
- [ ] Warm-cooler losses are attributed and recoverable.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- The cut counter must be published in field status for the four-cut UI to be truthful.
- A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce.
- A bunch unit with florist grades, a bunch-denominated cooler and nightly decay must exist server-side.
- Per-cut Celsius GDD and the flowering maturity gate must be exposed, or the bloom meter is decoration.
