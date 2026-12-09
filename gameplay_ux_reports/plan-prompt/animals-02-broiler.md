# Broiler batch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-02-broiler.md` against the current FarmBench dashboard.

## Verdict

Partially supported - placement, feeding, treatment and sale can be driven through the generic livestock tools, but the batch strip, phase stepper, growth/FCR views and the "value is realized at sale" rule have no UI.

## What the prompt asks for

- Place a 300-2,500 chick batch at a published per-chick price, with brooder housing and warmth/bedding settings.
- A Poultry card with a batch strip (age, weight, phase, FCR) and a Batch detail screen whose header shows chicks remaining, day N of ~63, average kg, phase chip, FCR, mortality and health.
- A three-step Starter/Grower/Finisher phase stepper with the active phase, daily kg, water demand and a wrong-phase warning; a mid-phase switch shows its 7-day transition penalty first.
- A growth tab with a weight curve, the batch dot, the ~3.5 kg market band and "days to target".
- A hard `live_sale_only` rule: no rising daily asset value; any "worth today" figure is labelled an estimate.
- A one-shot graded sale with a "sell now vs wait" comparison (feed cost/day versus gain/day) and a settlement line with grade and price.
- Brooder/pen capacity, warmth gauge, bedding condition, stocking density and ventilation notes.
- Health: disease cards, withdrawal countdown and treatment log; withdrawal blocks sale.
- Manure from the batch visible and usable.
- Warnings for heat, cold brooder, empty water, wrong phase, withdrawal and overdue batches.
- Empty state that restarts the next batch in two clicks; tutorial "Place your first batch" -> "Keep the brooder warm" -> "Sell at market weight".
- Chores as work orders, automation coverage shown next to chores, and an AI cockpit view of phase/sale decisions.
- Keyboard path, text phase names, tabular units, chart text summary and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a chick batch with count and housing | partial | partial | partial | "Buy animals" -> `buy_livestock` schema (species `broiler`, head, housing); no per-chick price or brooder setup in the dialog |
| Batch card and detail header (day, kg, phase, FCR, mortality) | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` shows only `species · head` |
| Phase stepper and wrong-phase / transition-penalty warning | no | partial | partial | `manage_livestock` feed args can include `transitionDays`, but no phase model or warning is rendered |
| Growth curve, market-weight band, days to target | no | no | no | No weight chart or herd time series in `GameScreen`/`PlayScreen` |
| No unrealized daily value shown as cash/NAV | partial | partial | partial | The HUD shows cash/debt/NAV only; no batch valuation exists, so the rule is trivially met by omission rather than explained |
| Sell batch with grade, weight, price, now-vs-wait | partial | partial | partial | "Sell livestock" (`manage_livestock` action=sell) has no quote, grade or comparison; result lands as a journal line |
| Brooder/pen capacity, warmth, bedding, ventilation | no | partial | partial | Housing is a plain `housingId` select; `HerdObservation` has `beddingDry`, `coldWetRisk`, `shelterKind` but `view-model.ts` drops them |
| Health, withdrawal, treatment log | partial | partial | partial | "Treat a herd" exists; `WITHDRAWAL_ACTIVE` is only explained post-hoc in `language.ts` |
| Manure visible and usable | no | partial | no | No manure action in `action-catalog.ts` |
| Warnings and next actions | partial | partial | no | Journal Alerts/Deadlines tabs render engine alerts; no batch-linked enabling actions |
| Empty state / restart in two clicks | no | no | no | No species empty state or batch lifecycle card |
| Tutorial for the batch loop | partial | no | no | `tutorial.ts` only has generic "Tend an animal" |
| AI batch view of phase and sale reasoning | no | no | no | `AIScreen.tsx` raw log; `RunDetail.tsx` transcript shows tool names only |

## Gaps

- `view-model.ts` `herdTiles` discards `avgWeightKg`, `healthPct`, `feedReserveKg`, `daysSinceBirth`, `beddingDry`, `coldWetRisk` and `welfare` that the herd observation already provides.
- `selected-entity.tsx` has no batch header, no phase chip, no growth or mortality display, and no empty-state restart.
- `action-catalog.ts` has no broiler verbs; `manage_poultry` (which carries the poultry cycle) is buried in the "specialist" list and shows its tool name in `tool-index-dialog.tsx`.
- `shop-dialog.tsx` Animals tab has no species cards or per-chick price; `action-dialog.tsx` has no quote preview for the one-shot sale.
- `journal-panel.tsx` has no batch settlement card; the sale is only a generic turn line in the local journal.
- `suggestions.ts` never produces "approaching market weight - book a sale"; `tutorial.ts` has no broiler objectives.
- No "live sale only" explainer exists, so a future valuation widget could accidentally violate the rule.

## Proposed UX

- **Poultry card, broiler mode:** shows "Broiler batch - day 45/63, 2.4 kg, Finisher, FCR 1.9, mortality 12" plus a health/heat icon.
- **Batch screen header:** chicks remaining, day N of ~63, average kg, phase chip (text, not color), FCR, mortality and health meter. A persistent note reads "This batch has no daily cash value; it is paid once at sale."
- **Home:** brooder card (capacity bar, warmth gauge, bedding condition, stocking density, ventilation note). "Move to pen" is disabled with the capacity reason when full.
- **Feed:** a Starter -> Grower -> Finisher stepper. The active step is filled and labelled with its day range. Feeding the wrong phase shows an inline warning with a "Switch to starter" button. Changing phase opens a confirm dialog that names the 7-day transition penalty.
- **Growth:** weight curve with the batch dot, a shaded 3.5 kg target band and "day 45: 2.4 kg, on track for day 63". A table toggle carries the same data.
- **Sell:** "Value is realized at sale" explainer, a grade quote table (live vs processing), and a now-vs-wait panel that shows feed cost/day against expected gain/day. The confirm dialog repeats grade, live weight and price/lb and cannot override them.
- **Health:** disease cards, treatment log and withdrawal countdown; Sell is disabled with days remaining.
- **Empty state:** "No batch in the brooder. Placing a batch costs X¢/chick and takes about nine weeks to market", with a "Place batch" button that reopens the placement dialog prefilled.
- **Flow:** place -> brooder setup -> weekly growth check-ins -> phase switches with warnings -> sale preview -> settlement card -> empty-state restart.

## Data and server needs

- Add a typed `BatchProgress` projection per herd: day of grow-out, average kg, phase, FCR, mortality, market-weight target, days-to-target and estimated sale range. Much of this is derivable from `HerdObservation` (`avgWeightKg`, `daysSinceBirth`, `head`, `healthPct`) plus catalog constants.
- Expose phase boundaries, the transition penalty and the live-sale-only flag as protocol fields so the UI never hardcodes the 21/42/63-day values.
- Provide the sale quote (grade, live weight, price/lb) in `PreviewResult.details` or a dedicated `saleQuote` block.
- Add a batch settlement `InboxEntryView` with grade, weight, price and payout.
- Project automation assets/power if the feeder/collector coverage is to be shown beside chores.
- Add a herd-detail route or embed `herdDetail` in `SessionDetail` for deep links.

## Accessibility

- Keyboard: map -> batch card -> tabs -> phase stepper (arrow keys) -> dialog; the sale confirmation traps focus and returns it.
- Phase names are always spelled out; color is never the only signal for phase, heat or withdrawal.
- "3.5 kg" is never a bare number; weights and FCR use tabular figures with units.
- The growth chart has a text summary and a data-table alternative.
- Reduced motion turns off the weight ticker; mortality events must not flash.
- Plain-language copy with brooder, FCR and withdrawal explained in tooltips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The UI never shows unrealized daily value for a growing batch as cash or NAV.
- [ ] The active phase and its boundaries are visible, with a wrong-phase warning.
- [ ] A mid-cycle ration switch shows the transition penalty before it is applied.
- [ ] Withdrawal blocks Sell with days remaining.
- [ ] The sale quote shows grade, live weight and price/lb and cannot be overridden.
- [ ] After sale, a new batch can start from the empty state in two clicks.

## Core dependencies (out of scope)

- Growth curves, FCR, mortality, heat coefficients and exact phase boundaries are engine calibration.
- Carcass grading and live/processing buyer gates are engine/catalog truth.
- HPAI draws and control-zone rules are engine rules surfaced as events.
- Meat-chicken and feed prices are catalog values.
