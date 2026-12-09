# Peach orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-03-peach-orchard.md` against the current FarmBench dashboard.

## Verdict

Partially supported - peach blocks can be established, pruned, thinned, harvested and removed through perennial tools, but the dashboard has no peach profile, blossom map icon, frost-watch chip, crop-load dial or NAV card.

## What the prompt asks for

- The peach block as a mid-priced, mid-horizon asset: $15,000/acre, three years to bearing, 15,000 lb/acre at 50¢.
- 800 chill hours taught, plus the early wake-up that makes peaches frost-tender.
- Prune window (350-60) and thin band (90-150) as seasonal appointments.
- Frost exposure visible on the block and in the harvest outlook.
- The moderate biennial swing so the player plans for an off year.
- NAV and block history honest across a 365-day run that cannot sell peaches.
- Guided Farm Shop > Perennials peach profile, blossom map icon, frost-watch chip in the weather rail, prune/thin alerts, NAV card.
- Manual Perennials tools, block picker, Orchard records.
- AI establish/prune/thin choices and the frost note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peach profile (chill, cost, price, windows) | no | no | no | No Perennials tab in the Shop (`shop-dialog.tsx:8-16`); `get_perennial_profiles` is a generic tool (`PlayScreen.tsx:667-792`) |
| Block card / blossom map icon | no | no | no | Map shows field rectangles only (`farm-board.tsx:93-159`); block on `field.perennialBlock` is not rendered (`field-state.ts:228`) |
| Establish with training | partial | partial | no | `establish_perennial_block` specialist tool (`action-catalog.ts:624-640`) |
| Prune / thin in windows | partial | partial | no | `prune_perennial_block`, `thin_perennial_fruit` tools; no window or band display |
| Frost-watch chip / outlook | no | partial | no | Weather card shows forecast (`weather-card.tsx`), but nothing ties frost to the peach block |
| Crop-load dial | no | no | no | No block detail; `view-model.ts:72-88` drops block data |
| NAV card | no | no | no | Single NAV number (`view-model.ts:156-163`) |
| Alerts actionable | partial | partial | no | Generic alert/deadline lists (`evidence-lists.tsx:143-356`) |
| "Not bearing" honesty | no | no | no | Harvest refusal is a code/message (`language.ts:32-38`) |

## Gaps

- No peach identity in the shop or on the map; the block is only a tool argument.
- Frost exposure - the defining risk of peaches - is not connected to the block or the harvest outlook.
- No age tracker, chill meter, crop-load band or prune/thin status.
- Window and once-per-year rules are invisible until a refusal.
- NAV, salvage and history are not shown.
- The biennial off-year is never explained.

## Proposed UX

- **Perennials shop section** with a peach profile card (800 chill hours, year 3, $15,000/acre, 15,000 lb/acre at 50¢, dormant 350-60, thin 90-150) and a "frost-tender" chip.
- **Peach block drawer** from the field tile: age tracker, chill meter, frost-watch chip (risk band plus a sentence: "Peaches bloom early; a hard frost can cost the year's fruit"), crop-load dial, prune/thin chips, NAV and next action.
- **Frost-watch strip** in the weather rail when the block is in a sensitive stage, with a link to the block.
- **Alert card** for prune/thin window notices with actions.
- **Not-bearing panel**: "Peaches first bear in year 3. This block is year 1 - the asset is the crop."
- Primary flow: profile -> establish -> prune -> thin -> read frost watch -> manage NAV.

## Data and server needs

- `TurnContext` needs `PerennialBlockView` (species, acres, age, bearing year, chill required/accrued, crop load/band, prune/thin done, frostRisk, NAV, salvage, history) and a frost signal tied to the field; neither is projected in `observation.ts` today.
- Protocol: `PerennialBlockView`, `FrostWatchView` in `protocol.ts`; route `GET /api/sessions/:id/perennials/:blockId`.
- Prune/thin previews need window status, cost and expected yield factor in `PreviewResult.details` (`protocol.ts:690-698`).
- `redactSeeds` strips keys containing "seed" (`observation.ts:22-36`); use a safe cultivar summary.
- `records.ts` does not label blocks; explicit projection is required.

## Accessibility

- Frost risk uses words and icons, not color only.
- The crop-load dial has a numeric field and band words.
- The window is a calendar band with text.
- Chill hours show a value and a progress bar.
- Reduced motion stops the blossom animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible and explained.
- [ ] Prune and thin obey window and once-per-year rules; alerts are actionable and history persists.
- [ ] Removal is single-posting and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal.
- NAV basis versus resale is a scoring detail.
- The bearing-age gate and horizon are engine rules.
