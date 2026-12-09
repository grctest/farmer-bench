# Food bank (Milltown Food Bank) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-15-food-bank.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a Donate tool exists in Manual and the food bank is a neighbour entity, but there is no Food Bank card, safety-gated donation dialog, non-cash receipt or standing history.

## What the prompt asks for

- Make donation a first-class, safe, non-cash outlet for unsellable but sound produce.
- Protect the player from donating something unsafe or untraceable.
- Teach the difference between a gift and a sale: no cash, no receivable, no ticket.
- Turn generosity into standing with a clear, bounded effect.
- Make the donation record durable and inspectable.
- Provide the Food Bank card in Neighbours, the Donate action on eligible lots, the donation receipt in the journal and the standing history.
- Provide a Donate dialog with lot details, a safety checklist (residue hold, traceability, soundness), quantity and a preview stating "No cash. +N standing. Lot removed."
- Provide a donation receipt with date, lot, quantity, standing change and a "not a sale" stamp, plus a standing timeline.
- Provide a lot status panel with the reason a lot is blocked and a recovery action (regrade, recondition, dispose).
- Check eligibility and explain why a lot can or cannot be donated.
- Warn about residue holds, missing traceability and full intake.
- After donation: a receipt, standing delta and lot removal with no revenue line.
- An unsafe-lot rejection is specific and non-destructive; the lot stays where it was.
- Block replayed donations with the receipt shown.
- Support produce donation, cash gift (clearly separate), standing view and town donation.
- In AI mode, show lot eligibility, safety checks, standing effect and the non-cash guarantee.
- Icon-plus-text safety gates, "No cash" at the top of the dialog, receipts as list/downloadable text, standing as number plus band, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Food Bank card with standing and intake | no | no | no | Food bank is a neighbour inside `TurnContext.observation`; no component reads it |
| Donate a lot from the lot card | no | partial | no | `donate` is a Manual tool in `PlayScreen`'s tool browser; no Guided action or lot button |
| Safety checklist (residue, traceability, soundness) | no | partial | no | Where the engine enforces gates the tool result carries the code; nothing is rendered as a checklist |
| Non-cash preview | partial | partial | no | `PreviewResults` shows code/sections/details; no explicit "No cash" statement |
| Donation receipt | no | no | no | No receipt component; the record is not in `SessionDetail` |
| Standing history | no | no | no | Standing is a raw neighbour field; no history |
| Lot status and recovery actions | no | partial | no | Inventory is a list of holdings; no blocked reason or Regrade/Dispose buttons |
| Cash gift kept separate from produce | no | partial | no | No cash-gift surface |
| Replayed donation blocked | no | no | no | No receipt to compare against |
| AI donation view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no Donate verb and no lot target; `donate` is a specialist tool.
- `src/_astro/src/components/game/records-dialog.tsx` lists ids only; there is no donation receipt or standing timeline.
- `src/_elysia/app/src/sessions/observation.ts` counts donations per neighbour but does not project a food-bank relationship, intake capacity or standing band.
- `src/_astro/src/components/game/journal-panel.tsx` has no donation entries beyond generic tool results.
- `src/_astro/src/components/play/holdings-card.tsx` shows product holdings as label plus quantity; no safety status or reason.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot state "no cash" or the standing gain.

## Proposed UX

- **Food Bank card (Guided, Neighbours):** name, kind badge, distance and bearing, standing band, "Accepting donations today" or "Closed", and today's intake capacity meter.
- **Donate dialog (from an inventory lot or the card):** lot details (product, quantity, grade, value), safety checklist rows - Residue hold, Traceability, Soundness - each with icon plus text (Pass / Blocked / Unknown), quantity input, and a preview panel: "No cash. +4 standing. Lot removed from inventory." Confirm is the only primary button and never looks like a Sell.
- **Donation receipt:** date, lot, quantity, standing change, and a "Not a sale" stamp; readable as a list and copyable as text.
- **Standing history:** timeline of donations and their effects on the Food Bank card.
- **Lot status panel:** when blocked, a specific reason ("Residue hold until day 14") with Regrade, Recondition or Dispose actions.
- **Capacity full:** "The food bank is full for today. Try tomorrow or another outlet." with Remind me tomorrow.
- **Cash gift:** a separate small form clearly labelled "Cash gift (charitable)" and never mixed with produce donations.
- **Primary flow:** unsellable lot appears -> open Donate -> gates run -> fix or choose another lot -> preview -> Confirm -> receipt and standing update -> lot leaves inventory with no revenue.

## Data and server needs

- Add a `foodBank` projection to `TurnContext`: standing, band, intake capacity/used, accepting state, donations history (day, lot, quantity, standingDelta) and blocked-lot reasons.
- Add lot-level safety fields (`residueHoldUntilDay`, `traceabilityStatus`, `soundness`) to the inventory projection.
- Add a `donationReceipts` collection to `SessionDetail` records with a replay guard.
- Extend `PreviewResult` for donation tools with the gate results, standing delta and an explicit `cashCents: 0`.
- Ensure no receivable or ticket is created for a donation in the records projection.
- Add `GET /api/sessions/:sessionId/food-bank`; reuse `/preview`.

## Accessibility

- Safety checklist uses icon plus text for each gate.
- The "No cash" guarantee is stated in words at the top of the dialog, not in fine print.
- Receipts are readable as a list and downloadable as text.
- Standing is shown as a number and a band.
- Reduced motion removes the receipt animation; the record stays.
- Confirmation is one clear button; there is no sale-like CTA.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can donate an unsellable sound lot without reading JSON.
- [ ] The preview clearly states that no cash is received.
- [ ] An unsafe or untraceable lot is refused with a specific reason and a recovery action.
- [ ] A donation produces a durable receipt and a standing change.
- [ ] A donated lot cannot also be sold, and never appears as a receivable.
- [ ] Intake capacity is visible and enforced.

## Core dependencies (out of scope)

- Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules. The UX presents them.
- The food bank catalog entry is catalog data; the UX reads it.
- No charity narrative beyond the standing mechanic, and no home-life dimension, is simulated.
