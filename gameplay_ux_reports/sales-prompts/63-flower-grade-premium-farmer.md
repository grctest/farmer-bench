# Flower grades and buyer standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/63-flower-grade-premium-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - grades, channel grade gates, standing and quality schedules are real engine data, but the dashboard shows none of the grade ladder, haircut reasons, standing widget or combined price preview.

## What the prompt asks for

- A grade ladder (A, B, C, cull) with the haircut at each rung and the reasons behind the current grade.
- A buyer standing relationship: score, band, trend and the delivery events that moved it.
- A guarantee that grade is earned at harvest and cannot be relabelled at sale time, with the UI saying where it came from.
- "What would improve this grade" hints: stem length, bloom count, turgor, damage, vase life.
- A price ladder card: base, grade multiplier, standing multiplier and final net, updating as the buyer changes.
- A grade chip on the lot everywhere it appears, consistent icon and label.
- A suspended-buyer block with an explanation and an alternative buyer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Inspect a lot's grade and reasons | no | no | no | Grade exists in `src/farmbench/engine/flower-quality.ts`; no lot detail in the UI |
| See the grade ladder and haircuts | no | no | no | `get_quality_schedule` read tool only; output is inbox text |
| Preview grade+standing price | no | no | no | `get_spot_quote` read tool; no quote projection in `TurnContext` |
| Sell with the engine grade | partial | partial | no | `sell_direct` / `sell_spot` / `sell_product` via generic forms; grade is engine-owned |
| View buyer standing | no | no | no | `get_market_standing` read tool; no widget |
| Suspended-buyer block | partial | partial | no | Engine gate; UI shows only a code in `journal-panel.tsx` |
| Grade chip on lots everywhere | no | no | no | `holdings-card.tsx:119` shows aggregated inventory without grade |

## Gaps

- `action-catalog.ts` has no grade or buyer verb; `get_quality_schedule`, `get_spot_quote` and `get_market_standing` are only in "More tools".
- `TurnContext` (`protocol.ts:647`) has no lot grade, dimension scores, buyer standing or price ladder, so no widget can be rendered without new projections.
- `TurnContext.inventory` (`observation.ts:113`) drops every lot-level quality attribute.
- The generic sale form may still display a `grade` argument even though the engine ignores it; nothing tells the player the field is read-only.
- Refusals have no redirect to the acceptable buyer, and there is no suspended-buyer explanation.

## Proposed UX

- **Flower Quality card** on the Guided farmstead: today's bunch lots by grade, average grade and any standing change.
- **Grade Inspector drawer**: four rungs A/B/C/cull with the haircut at each and the current rung highlighted; dimension bars with numbers (stem length, blooms, turgor, damage, vase life); plain-language reasons and improvement hints.
- **Buyer comparison table**: buyer, accepted grades, standing band, base, grade adjustment, standing adjustment, net; sortable and keyboard navigable.
- **Standing widget** on each buyer card: score out of 100, band name, sparkline plus a table option, and the last five outcomes.
- **Sale dialog**: grade chip is read-only with the note "Grade comes from the lot at harvest and cannot be changed here"; the player's typed price field is hidden or disabled with the same explanation.
- **Suspended state**: the sell button is replaced by "Standing suspended - deliver elsewhere to rebuild", with buttons to the other buyers.
- **Primary flow**: Quality card -> lot -> Inspector -> compare buyers -> sale dialog -> preview -> settle -> see standing delta.

## Data and server needs

- Add `GradeView`: `grade`, `ladder` (each rung with haircut), `dimensions` (name, value, threshold, status), `reasons`, `improvementHints`, `source: 'harvest'`.
- Add `BuyerStandingView`: `buyerId`, `score`, `band`, `history` (day, delta, reason), `suspended`, `acceptedGrades`.
- Add `PriceLadderView` per buyer/lot: `baseCents`, `gradeMultiplier`, `standingMultiplier`, `netCents`, `unit`.
- Surface these through `TurnContext` (`protocol.ts:647`) from `buildTurnContext` (`observation.ts:63`), reading the same engine tables as `get_quality_schedule`/`get_spot_quote`.
- Keep the sale write path unchanged; refusal envelopes should carry `enablingTool`/`alternativeBuyers`.

## Accessibility

- Keyboard path: Quality card -> lot -> buyer -> sale dialog, with visible focus.
- Grades use letter plus label plus shape icon, never colour alone; dimension bars have numeric values and a text summary.
- The price ladder is a real table announced row by row; money uses tabular figures.
- Reduced motion disables the ladder fill animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every grade shows its haircut and the reasons behind it.
- [ ] The grade is read-only at sale time and the UI says it came from harvest.
- [ ] Standing is shown with band, score and the events that moved it.
- [ ] The combined grade-and-standing price is previewed before settlement.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative.

## Core dependencies (out of scope)

- Exact grade haircuts, dimension thresholds and the standing-to-price formula are engine calibration.
- Which grades a buyer accepts and buyer catalog records are catalog truth.
- Grade derivation from stand health and post-harvest decay is engine truth.
- Standing bounds and the events that move standing are engine rules; the UI explains the outcome.
