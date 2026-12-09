# Honey-bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-09-honey-bees.md` against the current FarmBench dashboard.

## Verdict

Partially supported - apiary tools (`manage_bees`, treatment guard, contracts, harvest) exist in the engine and the observation carries an apiary block, but the dashboard has no Apiary card, hive grid, mite clock or pollination panel.

## What the prompt asks for

- An Apiary card and detail screen: colonies, mite load, queen status, stores, winter risk, bloom status.
- Bees are established at the apiary, not bought: `buy_livestock` for bees must show an apiary redirect instead.
- A hive grid, one card per hive, with population, health, mite gauge, queen chip, stores and last action.
- Yard/siting picker with bloom proximity, spray-zone adjacency, water access and drift exposure, and a warning before placement.
- Feed syrup toward a 15 kg winter line with a winter-risk badge.
- Varroa clock: mite chart with the day-190 peak marker, treatment calendar with day-42 due date and a withdrawal window that blocks honey sale.
- Requeen a queenless colony (25-day recovery), split when ready, move hives (night move cheaper than daylight), harvest graded honey (moisture, purity, smoke taint, grade, multiplier).
- Pollination contracts: hives assigned, expected fee, crop yield effect and breach warning when spraying own bloom or mowing strips.
- Warnings: mite load rising, treatment due, withdrawal, queenless, stores low, frost, mowed flower strip, spray on bloom, 31st colony.
- Harvest cards, pollination fee lines, colony-loss notices, and dead colonies leaving the grid with a cause and a replace action.
- Tutorial chain, splits/requeening/contracts after first harvest, chores as work orders, AI cockpit treat/split/harvest decisions.
- Keyboard path, icon+text for mite/queen/winter, tabular units, mite chart text/table, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Establish hive at the apiary (max 30) | partial | partial | partial | `manage_bees` is a specialist tool in More tools / the Manual tool list; no Apiary card |
| Buy-bees redirect from livestock shop | no | no | no | `buy_livestock` species enum explicitly filters bees out (`ANIMAL_IDS.filter(id => id !== 'bees')`); the shop silently omits them instead of redirecting |
| Apiary card and hive grid | no | no | no | `farm-board.tsx` has no apiary; Records lists hives as bare ids only |
| Apiary header: colonies, mite, queenless, stores, risk | no | no | no | `context.observation.apiary` exists but nothing in `_astro` reads it |
| Mite chart with day-190 peak and treatment calendar | no | partial | partial | `get_bee_treatment_guard` tool exists; no chart, calendar or withdrawal window UI |
| Feed syrup and winter stores vs 15 kg | partial | partial | partial | `manage_bees` feed action; no stores bar or winter-line display |
| Requeen / split / move day-vs-night | partial | partial | partial | `manage_bees` actions exist; no hive cards, stress comparison or readiness hints |
| Harvest graded honey lots | partial | partial | partial | `manage_bees` harvest plus apiary harvest registry; no lot cards or grade reason |
| Pollination contracts and breach risk | partial | partial | partial | Apiary contract tools exist; no contract card, crop yield chip or spray warning |
| Warnings and dead-colony grid state | partial | partial | no | Journal Alerts tab text only |
| Chores/work orders | partial | partial | no | `workforce-panel.tsx` lists workers, no apiary chore coverage |
| AI treat/split/harvest decisions | no | no | no | `AIScreen.tsx` raw log; transcript tool names only |

## Gaps

- `view-model.ts` has no apiary model at all; `FarmView` is fields, herds, buildings and weather only.
- `shop-dialog.tsx` Animals tab offers only the generic livestock purchase; the bees redirect copy (`USE_APIARY_TOOL` exists in `language.ts`) is never shown.
- `action-catalog.ts` has no apiary verbs; `manage_bees` appears only as a specialist row with its tool name in `tool-index-dialog.tsx`.
- `journal-panel.tsx` cannot show harvest grade with moisture/purity reasons or a colony-loss card with a cause.
- `schema-form.tsx` renders mite treatment, hive move and contract fields as raw arguments with no day-190/withdrawal context.
- `suggestions.ts`/`tutorial.ts` have no apiary nudges or objectives.

## Proposed UX

- **Apiary card (farmstead):** colonies of 30, average health, mite-load band, queenless count, stores and winter-risk badge, bloom icon.
- **Apiary screen header:** the same facts plus a bloom/weather strip.
- **Hive grid:** one card per hive - population, health, mite gauge, queen chip, stores bar and last action. Dead hives stay visible with a cause and a "Replace" action until cleared.
- **Yard/siting:** a placement picker with bloom proximity bonus, spray-zone adjacency, water access and drift exposure; placement is disabled with a warning until the siting is acceptable.
- **Health:** mite chart with the day-190 peak marker, a treatment calendar with the day-42 due date and the withdrawal window, queen-failure events and a requeen countdown.
- **Feed:** stores bar against the 15 kg winter line with a winter-risk badge.
- **Harvest:** honey lot cards with moisture %, purity %, smoke-taint flag, grade A/B/C and multiplier, plus a Sell action.
- **Contracts:** one card per crop with hives assigned, expected fee, yield effect chip and breach warning.
- **Flow:** establish -> site -> feed/treat on the mite clock -> split/requeen -> harvest -> contract -> winter prep. The `buy_livestock` form, when a bee product is chosen, links "Open apiary".

## Data and server needs

- Project the existing `observation.apiary` block into a typed `ApiaryView` in `TurnContext` (or read it in `_astro`), with colonies, health, mite load, queenless count, stores, winter risk and bloom.
- Add hive-level rows (population, impossible-to-derive states) and a treatment/withdrawal record.
- Emit harvest grades and colony losses as `InboxEntryView` entries with moisture/purity and cause.
- Add contract state (crop, hives, fee, yield effect, breach risk) to the context or a dedicated route.
- Return the apiary redirect code from `buy_livestock` for bees (or add a client-side redirect row) so the shop never silently omits bees.
- Expose the 30-colony cap and hive cost from the catalog.

## Accessibility

- Keyboard path map -> apiary -> hive card -> action; establish and harvest dialogs trap focus.
- Mite, queen and winter states use icon + text, never color alone.
- kg, %, prices and countdowns use tabular figures with units.
- The mite chart has a text summary and a data table.
- Reduced motion disables bee-flight animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Buying bees through the livestock shop is impossible and shows the apiary redirect.
- [ ] The mite treatment due date and withdrawal window are visible and enforced.
- [ ] Winter stores versus the 15 kg target are visible in autumn.
- [ ] A queenless colony shows population decline and the requeen action.
- [ ] Hive moves show daylight versus planned-night stress before committing.
- [ ] Honey grade and multiplier are shown with the moisture/purity reason.
- [ ] Pollination contracts show the crop yield effect and breach risk.

## Core dependencies (out of scope)

- Mite growth, queen failure, winter loss, honey grade thresholds and pollination multipliers are engine calibration.
- Honey and pollination prices and contract terms are catalog/engine truth.
- Bloom calendars, weather and drift exposure come from environmental systems.
- Crop yield effects are engine seam rules; the UI shows the resulting change.
