# Postharvest lines - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-06-postharvest-lines.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the postharvest tools exist and the server already projects line capacity and graded lots, but the dashboard has no packhouse card, pipeline view, seven-day window timer or grade ladder.

## What the prompt asks for

- Make the four postharvest lines distinct and understandable: wash/pack, hydro-cooler, forced-air cooler, grader/sizer.
- Make the seven-day processing window the central urgency: a lot must move through the chain, not sit.
- Show up to eight postharvest lines as a real capacity choice, separate from the six processing lines.
- Make grade improvement visible: what goes in versus what comes out and what it sells for.
- Explain that cooling preserves quality instead of degrading it for free.
- Keep every cost and capacity exact and every failure recoverable.
- Provide a packhouse card, pipeline view, window timer, process dialog, grade ladder and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Packhouse card with four line chips | no | no | no | The postharvest view exists only inside the raw observation (`observe-views.ts:4006-4056`); no component renders it |
| Build a postharvest line | partial | yes | no | `build_postharvest_line` is a specialist tool in More tools (`action-catalog.ts:624-640`) or Manual |
| Process a fresh lot | partial | yes | no | `process_harvest_lot` is a specialist tool; generic schema form (`schema-form.tsx`) with no grade/window preview |
| Seven-day window timer | no | no | no | No window field is projected into `TurnContext`; graded lots carry `ageDays`/`shelfLifeDays` server-side only |
| Grade in/out and sale-price delta | no | no | no | Grades are internal to the lot; Holdings aggregates inventory (`holdings-card.tsx`) with no grade ladder |
| Cooling preserves grade | no | no | no | The mechanic exists in the engine but is never explained in the UI |
| Capacity utilization (8 lines) | no | no | no | Per-line remaining kg is in the observation but not projected or shown |
| Empty state | no | no | no | No "No fresh lots" state |

## Gaps

- The postharvest seam is computed (`observe-views.ts:4006-4056`) but never reaches a component: line kind, capacity, remaining kg, graded lot age and shelf life are all hidden inside `TurnContext.observation`.
- No pipeline visual from harvest to wash/pack to cool to grade to sell; no per-lot days left.
- No window timer and no distinction between the seven-day processing window and shelf life, which is the prompt's central teaching point.
- No grade ladder or sale-price delta; a student cannot see whether an extra step paid.
- No capacity or line-cap feedback until a refusal.
- No cooling explanation.

## Proposed UX

- **Holdings → Packhouse card**: four line chips (wash/pack, hydro-cooler, forced-air cooler, grader/sizer), each with capacity and status, and a top line "3 of 8 lines built".
- **Pipeline view**: Harvest → Wash/Pack → Cool → Grade → Sell, with lot chips moving along; each chip shows days left.
- **Window timer** per lot: a seven-day countdown explicitly labelled "processing window, not shelf life", amber at 3 days, red at 1.
- **Process dialog**: lot picker, line picker and preview "Grade B → Grade A, 2 days used, cost $X, estimated sale +$Y".
- **Grade ladder**: cull → C → B → A → premium with the lot's current position marked.
- **Cooling note** after a cooling step: "Cooling preserved grade - no quality lost this step."
- **Expired-window card**: "The 7-day postharvest window closed - the lot can no longer be cooled or graded", with a salvage sale button.
- **Empty state**: "No fresh lots - harvest something first."
- Primary flow: harvest → window alert → packhouse → wash/pack → cool → grade → sell → review premium earned.

## Data and server needs

- Project the existing postharvest observation into `TurnContext`: `lines[]` (id, kind, capacityKgPerDay, remainingKg), `processedKgToday`, and `gradedLots[]` (lotId, grade, ageDays, shelfLifeDays, spoiled, enabling tool).
- Add `PostharvestWindowView` per fresh lot: harvested day, days left in the seven-day window, steps completed and grade history.
- Add `GradeLadderView` with the current grade and the sale price by grade.
- Protocol: `PostharvestLineView`, `PostharvestWindowView`, `GradeLadderView`; structured preview sections rather than primitive-only `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/postharvest`, `GET /api/sessions/:id/lots/:lotId/postharvest`.
- Redactions: Records skips `market` (`records.ts:15-29`), so grade prices must be served deliberately; `redactSeeds` (`observation.ts:22-36`) does not affect this data.

## Accessibility

- Keyboard path from harvest to the packhouse card and through each step.
- The grade ladder uses labels plus shapes, not colour alone.
- Units are days, kg, $ and grade letters; the window timer has a text value and is announced at 3, 1 and 0 days.
- Reduced motion on lot chips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take a fresh lot through the whole chain and sell it without the raw payload.
- [ ] The four lines are distinct and capped at 8 total.
- [ ] The 7-day window is visible at every step and is not confused with shelf life.
- [ ] The preview shows grade change, cost and sale-price delta.
- [ ] Cooling preserves grade rather than silently degrading it.
- [ ] An expired window is reported and recoverable.
- [ ] The sale price is grade-dependent and read-only.
- [ ] The AI cockpit can trace each lot's steps and the premium earned.

## Core dependencies (out of scope)

- Per-line capital and throughput values for the four postharvest lines.
- Grade derivation from lot/crop state and the processing-window mechanics.
- The shared graded sale gate across spot, elevator, logistics and Night outlets; NAV.
