# Vineyard grape - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-02-vineyard-grape.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the vineyard tools (`establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `get_perennial_profiles`) are reachable, but there is no vineyard profile, block card, vintage timeline, alert card or not-bearing panel.

## What the prompt asks for

- The vineyard as a premium long-horizon asset: $22,000/acre, $0.80/lb when it finally bears.
- Honesty: 700 chill hours and three years to bearing mean no grape sale in one 365-day run.
- The winter craft: prune in the dormant window (345-60), thin to 110-170% crop load, once each per year.
- The lightest biennial swing of any orchard - vines bear more steadily than apples or peaches.
- Training system as a style choice with cost and yield consequences.
- NAV and block history tracked across the years.
- Guided Farm Shop > Perennials profile, row-striped map tile, prune/thin alerts, Holdings NAV card.
- Manual Perennials tools, block picker, Vineyard records.
- AI vineyard plan and "not bearing this run" note in the trace.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vineyard profile with chill/cost/price | no | no | no | Shop has no Perennials tab (`shop-dialog.tsx:8-16`); `get_perennial_profiles` is a generic tool (`PlayScreen.tsx:667-792`) |
| Row-striped map tile / block card | no | no | no | Map draws one field rectangle with crop/stage/acres (`farm-board.tsx:93-159`); block lives under `field.perennialBlock` (`field-state.ts:228`) but is not rendered |
| Establish with training style | partial | partial | no | `establish_perennial_block` specialist tool (`action-catalog.ts:624-640`); raw form (`schema-form.tsx`) |
| Prune in winter window | partial | partial | no | `prune_perennial_block` tool; window only enforced server-side |
| Thin to band | partial | partial | no | `thin_perennial_fruit` tool; band not displayed |
| Age tracker / chill meter / load dial | no | no | no | No block detail surface; `view-model.ts:72-88` keeps only crop/stage/acres |
| Vintage timeline | no | no | no | No timeline anywhere |
| NAV card | no | no | no | One NAV figure in HUD/badges (`view-model.ts:156-163`) |
| Window alerts with actions | partial | partial | no | Generic alerts/deadlines with enabling tool chip (`evidence-lists.tsx:143-356`) |
| "Not bearing this run" note | no | no | no | Harvest refusal is a code/message (`language.ts:32-38`) |

## Gaps

- No Perennials shop or vineyard entry point; the identity of the block is only a tool argument.
- No block card with age, chill, crop load, prune/thin status or NAV.
- Training systems cannot be compared; cost and yield trade-off is hidden.
- Dormant window and once-per-year rules are invisible until a refusal.
- The horizon truth ("this run builds the asset, not the fruit") is nowhere in the UI.
- No vintage timeline or biennial explanation.

## Proposed UX

- **Perennials shop section** with a vineyard profile card: 700 chill hours, bears year 3, $22,000/acre, 8,000 lb/acre at $0.80/lb, dormant window 345-60, thin band 110-170, and a "premium asset" chip.
- **Vineyard block drawer** from the field tile: row graphic, age tracker, chill meter, crop-load dial with numeric input and band words, prune/thin chips, NAV line and next action.
- **Vintage timeline**: years as columns - planted, trained, first crop - with this run's position highlighted and a caption ("this run is one step on a longer road").
- **Alert card** for window open/closing with the enabling action.
- **Not-bearing panel**: "Vines first crop in year 3. This block is year 1. The value this year is the asset, not the fruit."
- **Training comparison** in the establish dialog (cost, expected yield, style note).
- Primary flow: profile -> establish -> prune -> thin -> inspect NAV/history.

## Data and server needs

- `TurnContext` needs `PerennialBlockView` (species, acres, age, bearing year, chill required/accrued, crop load/band, prune/thin done, training, NAV, history) plus `PerennialProfileView`; the block exists on the field record but is not projected in `observation.ts`.
- Protocol: `PerennialBlockView`, `PerennialProfileView` in `protocol.ts`; routes `GET /api/sessions/:id/perennials` and `/perennials/:blockId`.
- Establish/prune/thin previews need cost, window status and expected yield factor in `PreviewResult.details` (`protocol.ts:690-698`).
- `redactSeeds` strips keys containing "seed" (`observation.ts:22-36`), hiding vine stock identity; use a safe cultivar summary.
- `records.ts` does not label perennial blocks; explicit projection is required.

## Accessibility

- The dormant window is a calendar band with text.
- The crop-load control has a numeric field and band words.
- The vintage timeline is keyboard-navigable and reads as "Year 1: established, no fruit".
- Chill progress has a text value.
- Reduced motion stops the vine-row animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Establishment cost, NAV and years to bearing are shown before commitment.
- [ ] The game says plainly that no grape sale is possible in one 365-day run.
- [ ] Prune and thin respect the window and once-per-year rules; the training system changes cost and expected yield.
- [ ] Removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers.
- The bearing-age gate and horizon are engine rules.
- Frost and chilling come from the weather system.
