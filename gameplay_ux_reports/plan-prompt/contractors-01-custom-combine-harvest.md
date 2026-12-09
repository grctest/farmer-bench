# Custom combine harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-01-custom-combine-harvest.md` against the current FarmBench dashboard.

## Verdict

Partially supported: the contractor market can be read, a crew booked and a booking cancelled through the generic tool forms, but the quote curve, capacity calendar, maturity gate and settlement reconciliation that teach this service are not rendered.

## What the prompt asks for

- Discover the combine harvest service, read its eight-week quote curve, find a week with crew capacity and book a real field.
- Make the seasonal rhythm legible: peak week 30 with a three-week spread; book early into a lower-share week to save money and secure crew-days.
- Guarantee the hire is real work: the crew settles a harvest only on a mature stand; the player sees grain delivered and the ledger reconciled.
- Teach the reputation loop: honouring raises standing (+2) and capacity (0.8-1.2×); cancelling costs 25% and drops standing (-3).
- Keep refusals specific and recoverable: peak exhaustion, wrong phase, immature stand, below-quote offer, missing field, external labour disallowed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read quotes and capacity | no | partial | no | `get_contractor_market` specialist tool via `tool-index-dialog.tsx`; eight-week quotes appear as inbox text |
| Book a field/week | partial | partial | no | `hire_contractor` generic `ActionDialog` form with schema fields; `PlanTray` can batch |
| Quote chart / capacity calendar | no | no | no | No chart or calendar component; `PreviewResults` lists codes and changed sections |
| Maturity gate feedback | partial | partial | no | Engine returns a code; `language.ts` explains it generically, no "Waiting for maturity" state |
| Settlement card (cost vs grain) | partial | partial | no | Journal records the turn result; no settlement reconciliation view |
| Reputation and capacity multiplier | no | no | no | Reputation exists in the engine but no panel shows score, band or multiplier |
| Cancellation preview (25%, -3) | partial | partial | no | `cancel_contractor_booking` form has no penalty preview; confirmation is the generic Submit |

## Gaps

- There is no contractor market screen: quotes, booked share and crew-day pool are buried in a tool result.
- The booking form does not compute crew-days from acres or show the minimum accepted offer, total locked cost or cancellation penalty.
- `My Bookings` does not exist; bookings are only visible as generic records or inbox text.
- No maturity state is shown on a field or booking.
- Reputation has no UI anywhere in the dashboard.

## Proposed UX

Add a **Market → Contractors → Combine harvest** card: base rate, peak week, pool size, current quote range and a "best booked early" hint. It opens a **Quote chart** (weeks × ¢/acre with ceiling line, peak marker and current week) plus a **Capacity calendar** (week rows with remaining crew-days, booked share, a "you have booked" marker and disabled weeks with reasons). **Book harvest** is a dialog: field picker limited to M/A/E with crop and maturity status, acres, computed crew-days, quote per acre, offer input with the minimum accepted value, total cost and a cancellation-penalty preview. After booking, a **My Bookings** row shows status chips (booked / in progress / settled / cancelled), week, field, acres, cost and standing effect. A **Settlement card** compares cost paid, tonnes delivered, grade/moisture, NAV effect and a "was it worth it?" line. A **Maturity panel** says "Waiting for maturity" and offers "Wait" or "Rebook".

## Data and server needs

- `TurnContext` additions: `contractorMarket[]` per service/week (quote cents/acre, booked share, remaining crew-days), `contractorBookings[]` (id, service, field, week, acres, lockedCost, status, standingEffect), and `reputation` (score, band, capacityMultiplier).
- `hire_contractor` preview should return `crewDays`, `totalCents`, `minimumOffer`, `cancellationPenaltyCents` in `PreviewResult.details` via `manager.ts#preview`.
- Maturity comes from `fields[]` stage already in context; add a `harvestMature` boolean for clarity.
- Optional `GET /api/sessions/:id/contractors` and `/bookings` routes.
- Redaction: crew-day pools are public; seed-derived demand stays server-side.

## Accessibility

- The quote chart has a full data table; peak and current week are text labels, not colour alone.
- Weeks are written as "Week 30" with dates, not bare numbers.
- Cost fields show units (¢/acre, ¢ total) and tabular figures.
- The booking dialog is keyboard operable with focus management and inline errors tied to fields.
- Cancellation is a real dialog with consequence text, and the confirm button is not the default focus.
- Reduced motion disables chart and calendar transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The quote curve, peak week and remaining capacity are visible before choosing a week.
- [ ] Total cost and cancellation penalty are previewed before confirming either action.
- [ ] Harvest settles only on a mature stand and the player sees grain delivered.
- [ ] The ledger posts once and the settlement reconciles cost with grain value.
- [ ] Standing changes (+2/-3) and the capacity multiplier are explained.
- [ ] Every refusal names the cause and a next valid action.
- [ ] Peak-week scarcity is a lesson, not a dead end.

## Core dependencies (out of scope)

- Seeded crew-day pools, Gaussian demand, rate curve, reputation math and settlement are core-owned; the UI presents published quotes, capacity and results.
- Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them.
