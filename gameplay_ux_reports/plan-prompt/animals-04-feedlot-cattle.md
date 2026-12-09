# Feedlot pen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-04-feedlot-cattle.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a student can place, feed, treat and sell pen cattle through generic forms, but the pen strip, phase-gap warning, finish curve and grade settlement UI do not exist.

## What the prompt asks for

- Place up to 60 feeder cattle at a published per-head price and choose a pen facility with capacity, manure handling and a plain-language CFO/non-CFO compliance note shown before purchase.
- A Cattle pen card with head, average weight, days on feed and a phase chip, plus a Pen detail screen with Home, Feed, Health and Sell.
- A three-step Starter -> Grower -> Finisher strip with the current step filled and a warning when the sequence has a gap (and the gain penalty it causes).
- A ration builder with required grain + hay, a silage substitute slot, water demand and a live expected-daily-gain estimate that drops when the mix is wrong; grass-only must warn that grade is capped before commitment.
- A finish curve from ~380 kg to ~650 kg with a projected market date and a sell-window band.
- A graded sale: grade forecast (A/B/C) with factors, carcass weight, price/lb and a sell-now vs hold-one-week comparison.
- Pen condition/cleaning, stocking density, mud and heat notes; heat and water warnings before gain collapses.
- Withdrawal blocks slaughter with days remaining.
- Grade explanation at settlement ("grass-only ration capped the grade", "heat stress cost 12 kg").
- Two pens comparable and a second finishing cycle possible; manure visible and usable.
- Chores/work orders and auto feeder/scraper machine cards; AI cockpit showing placement and sale decisions with the grade outcome.
- Keyboard path, text+icon phase/grade, tabular units, chart alternative and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place feeder cattle and choose facility | partial | partial | partial | `buy-livestock` generic dialog; `buy_livestock` species `feedlot`/`beef_feedlot`, head, housingId; facility compliance note not shown |
| Pen card and Pen detail screen | no | no | no | `farm-board.tsx` generic herd tile; `selected-entity.tsx` single summary line |
| Pen header: kg, days on feed, phase, gain, FCR, heat | no | no | no | `view-model.ts` `herdTiles` keeps only id/species/head |
| Phase strip and gap penalty | no | partial | partial | `manage_livestock` feed accepts components; no phase model or penalty warning in the UI |
| Ration builder with gain estimate, grass-only cap | partial | partial | partial | Raw schema fields in `schema-form.tsx`; no live gain estimate or grade-cap warning |
| Finish curve and sell window | no | no | no | No time-series or projection panel |
| Graded sale with forecast and now-vs-hold | partial | partial | partial | `manage_livestock` action=sell; no grade, carcass weight or price preview |
| Pen condition, cleaning, density, mud/heat | partial | partial | partial | Some fields exist in the observation; no pen screen renders them |
| Withdrawal blocks slaughter | partial | partial | partial | `WITHDRAWAL_ACTIVE` explained post-hoc in `language.ts`; no countdown |
| Grade explanation at settlement | no | no | no | Generic journal line only |
| Compare two pens / second cycle | no | no | no | No pen comparison or empty-state restart |
| Manure visible and usable | no | partial | no | No manure action in the guided catalog |
| Auto feeder/scraper cards | no | partial | no | Automation tools exist only in More tools/the Manual list; assets are not in the context |
| AI decisions with grade outcome | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `view-model.ts` drops `avgWeightKg`, `healthPct`, `feedReserveKg`, `heatDanger`, `welfare` and `nutrition` from the herd observation; there is no days-on-feed or phase derivation.
- `selected-entity.tsx` has no pen surfaces, no phase strip and no grade forecast.
- `action-catalog.ts` has no finish/pen verbs; `manage_livestock` feed and sell are the only entries, with raw argument names.
- `action-dialog.tsx` previews dry-run codes and sections, not projected finish date, carcass value or grade band.
- `shop-dialog.tsx` has no facility chooser with capacity/compliance; `housingId` is a bare select.
- `journal-panel.tsx` has no settlement card and no grade explanation.
- `suggestions.ts` never says "Pen ready to finish - book a sale"; `tutorial.ts` has no feedlot objectives.

## Proposed UX

- **Cattle pen card:** head, average kg, "day 92/180", phase chip, health and heat badges.
- **Pen screen header:** head, average kg, days on feed of 180, phase chip, daily gain, FCR, health and heat.
- **Phase strip:** Starter -> Grower -> Finisher as connected steps; the current step is filled. A gap renders a warning row: "Sequence gap between starter and finisher - daily gain is penalized" with a "Review phases" button.
- **Home:** facility card (capacity, plain-language CFO note), stocking-density bar, pen-condition meter, mud/heat note, "Clean pen" action with cost/labour preview.
- **Feed:** ration builder with grain + hay required slots, a silage substitute slot and water demand. A live "expected daily gain" figure drops as the mix is wrong. A grass-only mix shows an inline grade-cap warning before the confirm button.
- **Finish tab:** weight curve 380 -> 650 kg, projected market date and a shaded sell window, plus a text summary and table toggle.
- **Sell:** grade forecast A/B/C with the factors that push it up or down, carcass weight, price/lb, and a "Sell now / Hold one week" card comparing feed cost and expected gain. The confirm dialog repeats the numbers.
- **Settlement card:** after sale, an inbox/journal card shows carcass weight, grade, price/lb and the mandatory grade explanation.
- **Empty state:** "Pen empty. Placing up to 60 feeder cattle costs X¢/head and takes about 180 days", with a Place button and a second-pen switcher.

## Data and server needs

- Add a `PenProgress` projection: days on feed, phase, daily gain, FCR, projected finish date, grade band and carcass estimate. Much is derivable from `avgWeightKg`, `daysSinceBirth`, `head`, plus catalog growth constants.
- Expose facility capacity and compliance categories as protocol fields with plain-language labels.
- Add sale quote details (grade, carcass weight, price/lb, factors) to `PreviewResult.details` and to the settlement `InboxEntryView`.
- Project phase-sequence state and the gain penalty so the UI can warn before commitment.
- Add a `GET /api/sessions/:id/herds/:herdId` detail route (or embed it) and keep the two-pen comparison on the same projection.
- Include automation assets/power in `TurnContext` for the feeder/scraper cards.

## Accessibility

- Keyboard path map -> pen -> tabs -> dialog; the sale dialog traps focus and returns it.
- Phase and grade use text plus icons, never color alone.
- Weights and prices use tabular numerals with units and locale formatting.
- The weight curve has a text summary and a data-table view.
- Reduced motion removes the pen-fill animation.
- Withdrawal and heat warnings are announced as text, not by flashing.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-phase sequence and any gap penalty are visible player concepts.
- [ ] Facility capacity and compliance character are shown before purchase.
- [ ] A grass-only ration warns about the grade cap before commitment.
- [ ] Withdrawal blocks slaughter and states the remaining days.
- [ ] Two pens can be compared and a second finishing cycle is possible.

## Core dependencies (out of scope)

- Growth, FCR, phase gain penalties, heat response and mortality are engine calibration.
- Carcass grading rules and buyer prices are engine/catalog truth.
- Facility compliance categories (CFO thresholds) are engine rules; the UI translates them.
- THI weather and storm/power events come from environmental systems.
