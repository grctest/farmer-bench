# Custom spraying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-02-custom-spraying.md` against the current FarmBench dashboard.

## Verdict

Partially supported: booking and spraying are each possible through the generic forms, but the dashboard never expresses the two-step relationship - that hiring a crew books capacity and does not spray the field - which is the whole point of this prompt.

## What the prompt asks for

- Make the enabling-tool relationship unmistakable: hiring a spray crew secures capacity; the player must still book a window and run the application.
- Discover the service, read eight-week quotes (900¢/acre base, peak week 16, capped at 2,250¢/acre), scan nine weeks and book a field in phase M/A/E.
- Keep the real application gates in front: product label, PHI/REI, applicator certification, calibration, wind, humidity/leaf wetness, pollinator hazard.
- Show capacity, reputation (0.8-1.2×), locked cost and the 25% cancellation penalty honestly.
- Never let a paid booking become a dead end: after booking, the "Apply spray" task stays visible with its window.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-step task card (book → apply) | no | no | no | No task model links a booking to an application; `suggestions.ts` has no contractor logic |
| Read spray quotes/capacity | no | partial | no | `get_contractor_market` tool output in `InboxCard` |
| Book crew | partial | partial | no | `hire_contractor` via generic `ActionDialog`; plan tray can batch |
| Apply spray with gates | partial | yes | no | `spray` action exists; the generic form shows schema fields, but no dedicated gate checklist |
| Label/PHI/weather/pollinator panel | no | partial | no | Weather card exists; label/PHI/pollinator gates appear only as tool errors in `language.ts` |
| Persistent "Apply spray" task after booking | no | no | no | No task or reminder is created by a booking |
| Reputation multiplier | no | no | no | No reputation UI |

## Gaps

- A booking and an application are unrelated records in the UI; nothing tells the player the booking did not spray anything.
- The spray action dialog does not pre-check label, PHI/REI, wind, humidity or pollinator conditions before submission.
- There is no "booked window" state on a field, and no blocked-application panel naming the failed gate.
- Cancellation penalty and standing loss are not previewed.
- The AI cockpit cannot show the booking and application as two distinct calls.

## Proposed UX

Add a **Two-step task card** for spray work: Step 1 "Book crew window" (with a check when done) and Step 2 "Apply spray", disabled until Step 1 completes with the reason shown. Booking dialog: field picker with crop and pest pressure, acres, crew-days, quote, minimum offer, total, cancellation penalty and the sentence "This books a crew. You will still need to apply the spray." After booking, a persistent task appears with the field and window. The **Spray planner** opens from it: product picker with label summary, rate calculator, PHI/REI countdown, weather panel (wind, humidity, leaf wetness, rain), pollinator card with hive proximity, applicator certification, calibration status and a final review. A **Blocked application panel** names the exact gate, why it failed and the next valid action ("Wait for wind below 15 km/h", "Choose another product", "Book another week"). An **Application receipt** lists gates passed, booking consumed, pest/disease change, residue note, ledger line and standing effect.

## Data and server needs

- `TurnContext` additions: `contractorMarket[]` for spraying, `contractorBookings[]` linked to field/week, `sprayReadiness` per field (label, PHI/REI remaining, wind, humidity, leaf wetness, pollinator hazard, certification, calibration) and `reputation`.
- The engine already evaluates these gates; expose their structured decisions in `PreviewResult.details` from `manager.ts#preview` so the checklist can be shown before submission.
- A booking id must be consumed by the application; surface the link in `TurnContext` and the receipt.
- Optional `GET /api/sessions/:id/contractors/spraying` in `manager.ts`.
- Redaction: seeds only.

## Accessibility

- The two-step card uses text states ("Done", "Next", "Blocked: no booking") rather than colour alone.
- Gate states are icon + label + reason; the checklist is a real list with headings.
- Weather values carry units and acceptable ranges.
- The planner is keyboard operable with focus managed across panels.
- Charts have data tables; reduced motion removes transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that hiring a crew does not spray the field.
- [ ] The "Apply spray" task is always visible and linked after a booking.
- [ ] Label, PHI/REI, weather and pollinator gates are explained before submission.
- [ ] Cost posts once and the settlement shows the application, not just the booking.
- [ ] The quote, total and cancellation penalty are previewed.
- [ ] Every block names the exact gate and a next action.
- [ ] Standing changes are shown and the capacity multiplier is explained.

## Core dependencies (out of scope)

- Crew pools, quote curves, reputation and settlement are core-owned; the UI reads the published market.
- Label, residue, weather and pollinator rules are engine-owned; the UI presents their decisions and never bypasses them.
