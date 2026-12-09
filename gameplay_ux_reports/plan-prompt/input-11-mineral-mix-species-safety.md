# Mineral mixes and species safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-11-mineral-mix-species-safety.md` against the current FarmBench dashboard.

## Verdict

Partially supported - minerals can be bought and fed through generic forms and copper status can be read with `assess_mineral_status`, but there are no species badges, no copper warning dialog and no withdrawal card on the herd or the sale dialog.

## What the prompt asks for

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a species mismatch, not a silent feed.
- If an override exists, make it explicit and show the copper toxicity risk and withdrawal consequence before confirming.
- Make toxicity visible: copper level, herd health, and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.
- Guided Farm: `Minerals` card in the feed barn, species badge on each product, `Copper warning` dialog at the trough, withdrawal badge on the sheep group, `Sale blocked` line in the sale dialog.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Feed herd`, mineral selector with species scope, health panel with copper level and withdrawal.
- AI cockpit: a herd-health trace with the mineral chosen, the species check and the withdrawal created.
- Mineral cards, trough dialog, copper warning panel, herd health card, sale block and recovery card.
- Before/after feedback, warnings, tutorials, chores crew, keyboard and number/unit support.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy cattle vs sheep mineral | partial | partial | partial | `order_input` (`inputs.ts`) via `shop-dialog.tsx`; products show name/category/id with no species badge or copper content |
| Feed mineral to a group | partial | partial | partial | Guided chore `Feed a herd` -> `manage_livestock` with `action=feed`; the schema form shows raw fields |
| Species safety check before feeding | no | partial | no | The engine enforces species scope on mineral lots; no UI states `Safe for sheep` or `Not for sheep - copper` beforehand |
| Read copper level and band | partial | partial | no | `assess_mineral_status` (`w3-read-tools.ts`) is a read tool; the herd observation (`observe.ts`) carries `mineral.copperBand`, but `view-model.ts` `herdTiles` drops it |
| Withdrawal countdown and sale block | partial | partial | no | Engine code `WITHDRAWAL_ACTIVE` is explained after the fact in `language.ts`; no countdown badge or sale-dialog block exists |
| Copper warning dialog with override | no | no | no | No warning component; the dangerous option is not distinguished in the form |
| Recovery with sheep mineral | no | no | no | No recovery card; the player must infer the fix |
| AI herd-health trace | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/components/game/shop-dialog.tsx` cannot show species, copper content or price, so cattle and sheep mineral look identical in the list.
- `src/_astro/src/components/forms/schema-form.tsx` renders the mineral lot as a generic entity picker with no species badge or safety line.
- There is no warning dialog, no override path and no recovery card.
- `src/_astro/src/game/view-model.ts` `herdTiles` keeps only id/species/head; copper band, health and withdrawal are discarded.
- The sale flow is a generic `sell_product` / `sell-livestock` form; it cannot show `Cannot sell for 18 more days - copper withdrawal`.
- The Alerts tab may show engine text, but nothing ties it to the sheep group or the trough.
- The AI cockpit has no herd-health view.

## Proposed UX

- **Mineral shelf (Shop > Feed):** two cards - `Cattle mineral` and `Sheep mineral` - each with a species badge in text, a copper content line, price and `Feed`.
- **Trough dialog (herd card -> Feed mineral):** the selected group and product, a safety block reading `Safe for sheep` or `Not for sheep - copper`, the amount to feed and the copper dose against the limit.
- **Copper warning:** a full-width panel - `Cattle mineral can poison sheep. Sheep need very little copper.` - with the copper limit, the dose, `Use sheep mineral` as the primary button and any override behind a secondary confirm with a reason field.
- **Herd health card:** a copper gauge with a word, symptoms, a withdrawal badge and the end date.
- **Sale block:** `Cannot sell for 18 more days - copper withdrawal` with the end date and the reason, shown in the sale dialog and on the group card.
- **Recovery card:** `Feed sheep mineral to correct the deficiency` with the expected effect and a note that no second toxicity charge applies.
- **Failure copy:** `Cattle mineral is not for sheep` with `Choose sheep mineral`; `This group already has copper toxicity` blocks further cattle mineral and points to recovery; a rejected feed consumes no lot and posts no cost.
- **AI cockpit:** a herd-health trace with the mineral chosen, the species check result and the withdrawal created.

## Data and server needs

- Product metadata for minerals: species scope, copper content, unit and price in `TurnContext.products` (`protocol.ts`).
- Herd projection with copper level/band, health status, withdrawal days remaining and end date; the observation already carries `mineral.copperBand` and withdrawal state, but `view-model.ts` drops it.
- The sale gate result (allowed / blocked with reason and end date) in the sell preview details.
- Extend `PreviewResult.details` for feed calls: species match, copper dose vs limit, health effect and withdrawal days.
- If an override is allowed by the engine, its required arguments and recorded risk must be in the schema; otherwise the UI must not invent a vet stamp.
- `suggestions.ts` rule: `Copper low on sheep - feed sheep mineral` and `Withdrawal ends in 3 days`.

## Accessibility

- Species is a text badge, not a colour; copper is a number with a unit and a word.
- The warning dialog traps focus on the safe choice and returns focus to the trough.
- Withdrawal is shown as days remaining and a date.
- Reduced motion keeps the gauge static.
- The mineral table has headers and readable prices.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or warned before any feed is consumed.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales.
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] Sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Copper composition, the toxicity model, withdrawal days and the sale gate are engine-owned.
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check.
- Mineral SKU composition is catalog data.
- The species-scope enforcement lives in the engine; the UI can only reflect its verdict.
