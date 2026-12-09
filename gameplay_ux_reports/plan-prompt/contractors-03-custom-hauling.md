# Custom grain hauling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-03-custom-hauling.md` against the current FarmBench dashboard.

## Verdict

Partially supported: haul-crew booking and grain delivery are both possible through existing tools, but nothing in the UI distinguishes "recorded-only hire" from "delivery", so the most damaging misunderstanding in the contractor set is left unguarded.

## What the prompt asks for

- Be radically honest: a hauling hire records crew-days and posts an expense; it does not move grain, change bin stock or create a receivable.
- Discover the service, read 700¢/acre base quotes (peak week 31, cap 1,750¢/acre), scan nine weeks and book a field in M/A/E.
- Prevent paying for a haul crew while believing the grain was delivered.
- Show capacity, reputation, locked cost and the 25% cancellation penalty without pretending the hire is a delivery.
- Guide the player from "I need grain moved" to the real delivery flow first; present the crew hire as optional capacity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Delivery-first grain task | partial | partial | no | `sell` action and elevator/logistics tools exist; no "Grain to move" card or delivery form |
| Recorded-only banner on the hire | no | no | no | `hire_contractor` generic form has no service-specific honesty copy |
| Read haul quotes/capacity | no | partial | no | `get_contractor_market` output as inbox text |
| My Bookings with "Recorded only" chip | no | no | no | No bookings table; bookings appear only as generic records |
| Explicit bin unchanged after hire | no | no | no | No bin/inventory delta card beyond the journal turn line |
| Reconciliation: crew cost vs delivery revenue | no | no | no | No settlement card comparing the two |
| Cancellation preview | partial | partial | no | `cancel_contractor_booking` form has no penalty preview |

## Gaps

- The hire form looks like every other contractor form; nothing says it moves no grain.
- There is no link between a haul booking and the separate delivery flow.
- No bin-stock display exists in Guided Farm, and the Holdings inventory card is aggregated by product with no before/after delta.
- No "Recorded only" chip in any list, and no reconciliation view.
- The AI cockpit cannot distinguish the two calls in its log.

## Proposed UX

Make **Deliver grain** the primary path in a **Grain to move** card: commodity, quantity, elevator, truck, receiving window and freight preview. Offer a secondary "Hire a haul crew" explainer with a **Recorded-only** badge. The hire dialog keeps a persistent banner and repeats at the confirm button: "Hiring a haul crew books capacity and records a cost. It does not move grain. Use Deliver grain for that." After booking, **My Bookings** shows a "Recorded only" chip, and the card explicitly reports "Bin stock unchanged · no receivable created". A **Reconciliation** card then places the crew cost beside the actual delivered tonnes, freight and net from the delivery receipt.

## Data and server needs

- `TurnContext` additions: `grainInventory[]` with per-bin stock and deltas, `contractorBookings[]` flagged `recordedOnly: true`, and `deliveryReceipts[]` (tonnes, buyer, freight, receivable).
- `hire_contractor` preview should return `totalCents`, `cancellationPenaltyCents` and `movesGrain: false` in `PreviewResult.details`.
- Delivery needs its own route/tool path with the receiving-window gates; do not let a haul booking satisfy a delivery gate.
- Optional `GET /api/sessions/:id/grain` in `manager.ts`.
- Redaction: seeds only.

## Accessibility

- The recorded-only badge is text plus icon, never colour alone, and repeats at the confirm button.
- Delivery and hire screens have distinct headings and task names so they cannot be confused in screen-reader navigation.
- Charts have data tables; prices carry units and tabular figures.
- Dialogs manage focus and inline errors.
- Reduced motion removes transitions.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between hiring a haul crew and delivering grain.
- [ ] The recorded-only warning appears on the service card and at confirmation.
- [ ] A haul booking posts cost and crew-days but changes no bin stock, inventory or receivable.
- [ ] Delivery is a separate, complete flow that moves grain and posts freight.
- [ ] The reconciliation shows crew cost beside real delivery revenue.
- [ ] Quote, total and cancellation penalty are previewed.
- [ ] No UI copy or badge implies a haul booking delivered grain.
- [ ] A cancelled booking leaves no phantom delivery.

## Core dependencies (out of scope)

- Whether a haul crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect.
- The real elevator delivery, freight and receivable settlement are core-owned; the UI presents them as the separate path they are.
