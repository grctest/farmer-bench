# Strawberry planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-05-strawberry-planting.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the full chain is technically reachable (establish, prune, thin, harvest, sell fruit, remove) through perennial tools plus the generic inventory/sale actions, but there is no strawberry profile, provisional badge, block card, harvest card or lot card.

## What the prompt asks for

- Strawberry as the only in-year perennial: one-year bearing, harvestable inside a 365-day run.
- Yield and price marked provisional - an "unverified estimate" badge wherever they appear.
- The same care rhythm as other blocks: dormant prune window (340-60), thin to 90-150%, once each.
- 400 chill hours as a modest sleep requirement.
- The full chain: establish, care, harvest at grade, mint a fruit lot, sell.
- NAV and removal visible even for a fast crop.
- Guided Farm Shop > Perennials strawberry profile with a "Fast-bearing" ribbon, block card on the map, prune/thin alerts, harvest suggestion, fruit-lot inbox card.
- Manual Perennials and Sales tools, block and lot pickers, Orchard records.
- AI full in-year cycle with provisional figures flagged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strawberry profile + fast-bearing ribbon | no | no | no | Shop has no Perennials tab (`shop-dialog.tsx:8-16`); `get_perennial_profiles` is a generic tool (`PlayScreen.tsx:667-792`) |
| Provisional badge on yield/price | no | no | no | No profile surface; tool output is plain text |
| Establish / prune / thin | partial | partial | no | Perennial tools as specialist buttons (`action-catalog.ts:624-640`) with raw forms (`schema-form.tsx`) |
| Harvest at grade and mint lot | partial | partial | no | `harvest_perennial_block` tool; result appears as journal text (`journal-panel.tsx:116-196`) |
| Sell fruit lot | partial | partial | no | `sell_product` generic action (`action-catalog.ts:311-316`); `sell_perennial_fruit` tool |
| Block card / age / chill / load dial | no | no | no | No block detail; field tile drops block data (`view-model.ts:72-88`) |
| Harvest readiness + estimate badge | no | no | no | No readiness panel; suggestion engine only knows mature field stages (`suggestions.ts:35-46`) |
| NAV + removal | no | no | no | Single NAV figure (`view-model.ts:156-163`); no salvage card |

## Gaps

- No Perennials shop entry; strawberry cannot be found as a "start here" crop.
- The provisional nature of yield/price is not surfaced anywhere - a real trust problem if numbers are shown.
- No block card with age, chill, crop load, prune/thin status or harvest readiness.
- No harvest card with expected pounds, grade mix, lot id and estimate flag.
- No fruit-lot card or sale reconciliation.
- The in-year opportunity is not called out, so players miss the one perennial they can cash this run.

## Proposed UX

- **Perennials shop section** with a strawberry profile card and a "Fast-bearing" ribbon; the provisional chip sits next to the yield and price with a tooltip ("provisional benchmark, not a verified market").
- **Strawberry block drawer** from the field tile: age tracker ("Year 1 - bearing this year"), chill meter, crop-load dial, prune/thin chips, harvest readiness bar and NAV.
- **Harvest card**: expected pounds, grade range, lot id and estimated value - every number carrying the Estimate badge.
- **Sale card**: lot, buyer, price and net, with the season margin.
- **Alert card** for prune/thin/harvest windows.
- **Empty state**: "No strawberry planting. It is the fastest way to learn the orchard tools."
- Primary flow: establish -> prune -> thin -> harvest -> grade/mint -> sell -> reconcile margin.

## Data and server needs

- `TurnContext` needs `PerennialBlockView` (species, acres, age, bearing year this run, chill, crop load/band, prune/thin done, harvest readiness, estimate flag) and `FruitLotView` (lot id, grade, pounds, value, provisional flag); the block is on the field record but not projected in `observation.ts`.
- Protocol: `PerennialBlockView`, `FruitLotView`, `HarvestEstimateView` in `protocol.ts`; routes `GET /api/sessions/:id/perennials/:blockId` and `GET /api/sessions/:id/fruit-lots`.
- The harvest preview should return expected pounds, grade range and value with an `estimate: true` marker in `PreviewResult.details` (`protocol.ts:690-698`).
- `redactSeeds` strips keys containing "seed" (`observation.ts:22-36`), hiding plug/seed identity; use a safe cultivar summary.
- `records.ts` does not label blocks or fruit lots; explicit projection is required.

## Accessibility

- The "Estimate" badge is text plus icon, with the explanation available by keyboard.
- The window is a calendar band with text.
- The crop-load dial has a numeric field.
- Pounds, grade and money are tabular with units.
- Reduced motion stops the berry animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The provisional yield and price are marked wherever they appear.
- [ ] Cost and NAV are shown before establishment.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] Harvest mints a graded lot and the sale posts proceeds once; removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- The provisional yield and price are catalog estimates; the UI must not present them as verified.
- NAV basis versus resale is a scoring detail.
- Frost exposure for tender crops comes from the weather and water-rights systems.
