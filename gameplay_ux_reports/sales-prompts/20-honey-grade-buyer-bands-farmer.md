# Honey grade and buyer bands - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Honey can be sold with `sell_product` and the engine already computes honey grade, buyer premium and standing, but the dashboard shows none of it: no grade badge, buyer bands, capacity or premium receipt.

## What the prompt asks for

- A honey lot card with grade A/B/C, kg quantity, moisture and purity bars and the reason for the grade.
- A Honey buyers board: per-buyer standing band, remaining daily capacity, premium chip and net price range.
- A sell dialog with quantity stepper, buyer picker, live quote panel and a split-across-buyers tab.
- A receipt drawer with gross, premium, fees, net, standing change and capacity consumed.
- Honest pricing: the buyer sets the price, the player never types one; a premium chip must appear on the receipt or not be shown.
- Warnings for buyer capacity, grade C earning no premium, standing-band differences and selling below your band.
- Standing progression from real sale outcomes, visible on the buyer card.
- Journal/inbox entries after the sale, with the receipt linked back to the lot.
- An AI cockpit that annotates harvest, split and sell calls with grade, band, capacity and realized price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honey lot with grade and reason | no | no | no | Holdings inventory rows show product, quantity, value and lot count only (`src/_astro/src/components/play/holdings-card.tsx`); grade exists in `observe.ts` `sales.credentials.honeyGrade` and `apiary[].storedGrade` |
| Buyer board with standing, capacity, premium, net | no | no | no | No Market component exists; `sales.buyerStanding` in `src/farmbench/engine/observe.ts` is never projected or rendered |
| Sell with buyer choice and live quote | partial | partial | no | Guided `Sell product` action (`src/_astro/src/game/action-catalog.ts`) and Manual `sell_product` form (`SchemaForm`) submit blind; `PreviewResults` shows generic details only |
| Split one lot across buyers | no | partial | no | Manual can stage several `sell_product` calls in one batch (`PlayScreen.tsx`), but there is no running total or per-buyer quote |
| Receipt with premium, fees, net, standing, capacity | no | no | no | Inbox text blob (`InboxEntryView.text` via `describeData` in `manager.ts`); journal turns list the tool code only (`journal-panel.tsx`) |
| Price set by buyer, never typed | partial | partial | no | Engine ignores caller price (`src/farmbench/tools/registry/markets.ts:838`), but the UI never says so and shows whatever price args the schema declares |
| Standing progression and warnings | no | no | no | `reputation`/`market` are in `SKIP_KEYS` of `src/_elysia/app/src/sessions/records.ts`; only a cash delta appears in "Since last turn" (`feedback.ts`) |
| AI decision comparison | no | no | partial | `AIScreen.tsx` shows job logs; `/runs` transcript lists tool names only (`TranscriptEntryView` in `protocol.ts`) |

## Gaps

- `src/_elysia/app/src/sessions/observation.ts` aggregates inventory by `productId + unit`, so per-lot grade, moisture and purity never reach the client.
- There is no market board, buyer card or receipt surface anywhere in `src/_astro/src`; `JournalPanel` shows deadlines as kind/days/amount only.
- `ActionDialog` has a generic `Preview` and `Do it`; no capacity check, premium line or split editor, and it cannot explain why a price field is ignored.
- Buyer standing changes are invisible: the "Since last turn" card only reports cash, inbox, alert and deadline deltas.
- Manual's entity picker for products comes from aggregated holdings, so a player cannot target a specific graded lot.

## Proposed UX

- **Honey buyers card** (Guided Farm, Market group): one row per buyer with name, standing badge (Bronze/Silver/Gold with text), capacity meter labelled `200 of 800 kg left today`, premium chip and `Net $4.85/kg`.
- **Honey lot card** (Holdings > Animal products > Honey): grade badge with letter + word (`B - good`), kg, moisture/purity bars with numeric labels and a reason sentence: `Grade B - moisture 18.2% (limit 18.5%), purity 96%`.
- **Sell honey dialog**: quantity stepper prefixed by `You have 640 kg`, buyer picker sorted by net with capacity shown, and a live quote panel (`640 kg x $5.00 - premium $0.10 - fees $2.40 = net $3,196.00`). A `Split across buyers` tab adds buyer/quantity rows with a running total and a remaining-kg counter; `Confirm` is blocked when a row exceeds that buyer's capacity, with the reason inline.
- **Receipt drawer** after submission: gross, premium, fees, net in large type, plus `Standing: Bronze -> Bronze +12` and `Capacity used: 640 of 800 kg`. Buttons `Open lot`, `Open journal`.
- **Empty state**: `No honey buyers are open yet. Harvest honey or raise your standing to attract them.`
- **Primary flow**: open the honey lot -> `Sell` -> pick buyer -> read quote -> optionally split -> confirm -> receipt -> lot and buyer card update.

## Data and server needs

- Add a `market` (or `sales`) projection to `TurnContext` (`src/_elysia/app/src/protocol.ts:647`): honey lots (`lotId`, product, quantity, unit, grade, moisture, purity, band), buyers (`counterpartyId`, name, score, band, premiumPct, capacityUsed/Left, netQuoteCentsPerUnit, `enablingTool`).
- Expose `sales.credentials.honeyGrade`, `honeyBuyerPremiumPct` and `sales.buyerStanding` from `observe.ts` instead of leaving them inside raw `observation`.
- Return structured receipt lines from `sell_product` (gross, premium, fees, net, standing delta, capacity) so `InboxEntryView.details` can render them; stop dropping `market`/`reputation` in `records.ts` or add a dedicated projection.
- Redaction: keep band cutoffs and premium formulas hidden; show only the applied multiplier.

## Accessibility

- Keyboard path: Holdings -> honey lot -> Sell -> buyer -> quantity -> Confirm; `ActionDialog` already traps focus and returns it on close (`useFocusTrap`).
- Grade and standing use icon + letter + word, never colour alone; capacity meters carry numeric labels.
- Prices, kg and percentages use tabular figures with units; the buyer list has a text summary and a table view.
- `prefers-reduced-motion` disables honey-drip and meter-fill animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A honey lot shows its grade, the reason and the price band it falls into.
- [ ] The buyer board shows standing band, remaining capacity and any premium before the player commits.
- [ ] The quoted net price equals the cash posted in the receipt.
- [ ] A premium shown on a buyer card appears as a receipt line item, or is not shown at all.
- [ ] A sale larger than a buyer's capacity is blocked with a split suggestion.
- [ ] Splitting one lot across buyers produces separate receipts that add up to the quantity sold.
- [ ] Standing changes only from real sale outcomes and is visible on the buyer card.
- [ ] The player cannot type a price anywhere in the honey sale flow.

## Core dependencies (out of scope)

- Grade thresholds for moisture, purity and defects, band cutoffs, premium percentages and buyer capacity bands are engine and catalog calibration.
- Whether standing is global or per buyer, and how it decays, is engine state.
- Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them.
