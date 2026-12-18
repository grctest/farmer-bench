# Food bank (Milltown Food Bank) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-15-food-bank.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - a donation is a real, replay-safe engine transfer with a standing gain, a daily intake cap and NAV neutralisation, the food bank appears as a counterparty with an intake badge and a readable donation history, and the generic irreversible donate form is reachable. Since the previous report, `DUPLICATE_DONATION` gained plain copy and the published donation history now carries product and cash amount per record. What has not moved: there is still no donation dialog with an eligibility list, safety checklist, no-cash preview, "not a sale" receipt or recovery actions beside a refusal, the intake badge is not a meter and does not bound the quantity field, and the food bank's distance and bearing are still published but never rendered.

## What the prompt asks for

- Donation as a first-class, safe, non-cash outlet for unsellable but sound produce.
- Protection from donating something unsafe or untraceable.
- The difference taught between a gift and a sale: no cash, no receivable, no ticket.
- Generosity turned into standing with a clear, bounded effect.
- A donation record that is durable and inspectable.
- A Food Bank card in Neighbours, a Donate action on eligible lots, a receipt in the journal and the standing history.
- Manual community donation and neighbour trade tools; an AI-cockpit donation job view with eligibility, safety checks, standing effect and the non-cash guarantee.
- The core loop: notice an unsellable lot and an accepting food bank, choose Donate, check safety and capacity, confirm a preview that says exactly "no cash, no ticket, standing gain, lot removed", then see a receipt and the lot leave inventory without revenue.
- Actions for donating a lot, checking eligibility, reading a receipt, a cash gift, viewing standing and donating to the town, with quantity bounded by the lot and today's intake room.
- A Food Bank card with name, kind, distance, bearing, standing band, intake capacity and an Accepting/Closed state.
- A donate dialog with lot details, a safety checklist (residue hold, traceability, soundness), quantity, and a preview that never looks like a payout.
- A simple receipt with date, lot, quantity, standing change and a "not a sale" stamp, plus a standing timeline and a lot status panel with a recovery action.
- Before commitment, the exact safety gate results and the standing effect; warnings for a residue hold, a missing trace record and a full intake.
- After commitment, a receipt, a standing delta and a lot removal with no revenue line; an unsafe refusal is specific and non-destructive.
- The preview restating lot, quantity, standing gain and "No cash" above the confirm button, which says Donate, never Sell or Submit.
- A receipt in the dialog with the stamp and "Donate another", then a link to the journal copy.
- Progressive unlocks: the card on the first unsellable lot, standing history and town donation after the first gift, the safety explainer after a block, then multiple outlets.
- Failure paths for an unsafe lot, an untraceable lot, a full intake, a sale disguised as a donation, and a replayed donation.
- No worker required; an automated routine may only pass the same gates and must report each transfer; hauling may reuse a logistics job but the donation record stays separate from a sale ticket.
- Accessibility: icon plus text gates, the no-cash guarantee in words at the top, list-readable receipts, number-plus-band standing, reduced motion, one clear confirmation, keyboard completeness, 360 px fit, 44 px target, axe-clean, and a confirm name of "Donate to Milltown Food Bank" that never reads like a sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Food Bank card: name, distance, standing, intake, accepting state | partial | partial | partial | Relation sentence `neighbours-desk.tsx:45-50`; intake badge `counterparty-panel.tsx:387-415`; distance/bearing published `observe-views.ts:2162-2167` but unrendered |
| Donate action on eligible lots | partial | partial | no | `donate` tool `community.ts:1383-1392`; specialist fallback action `action-catalog.ts:2694-2715`; no lot eligibility list |
| Safety checklist: residue, traceability, soundness | no | no | no | Gates `community.ts:274-329` and `:1452-1475`; reasons appear only after commit |
| Intake capacity meter and bounded quantity | partial | partial | no | Remaining units badge `counterparty-panel.tsx:387-415`; no meter and no bound on the field (`community.ts:1452-1466` enforces at commit) |
| Non-cash preview: no cash, standing, lot removed | no | no | no | No donate case in `action-summary.ts:466-483` |
| Donation receipt with "not a sale" stamp | partial | partial | partial | Generic receipt `action-dialog.tsx:1043-1133`; transfer id and gain in result details `community.ts:1510-1524`; no stamp or standing line |
| Donation history and standing timeline | yes | partial | partial | `counterpartyCauses` `counterparty-plan.ts:367-429`; published history `observe-views.ts:2159-2183` |
| Blocked lot reason and recovery action | partial | partial | no | `INTAKE_CAPACITY_EXCEEDED` `language.ts:165-166`; `TRACEABILITY_INCOMPLETE` `language.ts:76-77`; `RESIDUE_HOLD_ACTIVE` `language.ts:351-352`; no recovery beside the gate |
| Replay block | partial | partial | no | `DUPLICATE_DONATION` copy `language.ts:558-559`; engine `community.ts:327-335`; original receipt not shown |
| Refusal is non-destructive | yes | partial | partial | Engine checks before any move `community.ts:1435-1441`; generic error surface |
| Pre-commit deal visible | no | no | no | Nothing restates the deal before confirm |
| Empty state | partial | n/a | n/a | No donation empty state; "No matching actions." `counterparty-panel.tsx:354-356` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

Prior gaps were re-checked one by one against the current code; all remain open unless marked otherwise, and new findings are marked (new).

- There is no donation dialog or wizard: `donate` has no action-catalog definition or tailored fields and is only listed as irreversible (`action-catalog.ts:2512`) with the generic acknowledgement (`action-dialog.tsx:787-797`) before falling through to the specialist action generator (`action-catalog.ts:2694-2715`), so it opens the generic schema form. No `donate` override exists in `action-fields.ts` or `tool-form-overrides.ts`.
- Safety gates are invisible until refusal: residue hold, traceability, soundness and intake phase live in `donationPreconditions` (`community.ts:274-329`) and the lot checks at `community.ts:1452-1475`, and only their codes come back.
- Intake remaining is a badge in the Counterparty header (`counterparty-panel.tsx:387-415`); there is no capacity meter, no "120 of 200 accepted today", and the quantity field is not bounded by it.
- No preview says "No cash. +N standing. Lot removed." before commit; the form looks like any other spend or sale form.
- The receipt is the generic money-line receipt (`action-dialog.tsx:1043-1133`). `standingGain` and `transferId` are in the result details (`community.ts:1510-1524`) but are not rendered as receipt lines, and nothing carries a "not a sale" stamp.
- Donation history is a cause row - day, Donation badge, signed delta, cash detail - inside a mixed causes list (`counterparty-panel.tsx:218-261`); there is no donation timeline or durable receipt list.
- A refusal surfaces only a code. `DUPLICATE_DONATION` now reads in plain words (fixed below), but recovery actions (Regrade, Dispose) are still not offered beside the block.
- (fixed) `DUPLICATE_DONATION` now has language.ts copy: "That donation was already recorded; the earlier one stands." (`language.ts:558-559`). The original receipt is still not shown.
- The food bank's distance and bearing are already published per neighbour (`observe-views.ts:2166-2167`) but the counterparty row ignores them.
- There is no "accepting today" state; the intake phase gate is engine-only (`community.ts:321-326`).
- The food bank has no card of its own: it is one row among counterparties (`counterparty-panel.tsx:108-131`) and one sentence in the Neighbours desk (`neighbours-desk.tsx:45-50`).
- (new) The published donation history now carries `productId` and `amountCents` per record (`observe-views.ts:2172-2182`), but not `transferId` or `lotId`, so a durable receipt still cannot be reconstructed from the projection.
- (new) The donation's standing gain is deliberately neutralised in NAV (`scoring.ts:630-653`), and no preview or receipt says so - a player can reasonably read "+N standing" as adding to farm value.

## Proposed UX

- **Food bank card** in the Neighbours directory: "Milltown Food Bank", a kind icon plus text, distance and bearing, standing band, "Open today · 120 of 200 units left" or "Closed until tomorrow", and a donation count.
- **Donate dialog**, opened from a lot or the card:
  1. Lot picker listing eligible lots first and blocked lots with the reason kept visible.
  2. Safety chips - residue hold (with the day it clears), traceability, soundness - each icon plus text; a blocked chip names the gate and links to `Regrade` or `Dispose`.
  3. Quantity bounded by the smaller of the lot and today's intake room, unit-labelled, with "120 of 200 accepted today".
  4. Preview: "No cash. +N standing (estimate). Lot removed from inventory." with the destination and intake after.
  5. Confirm button "Donate to Milltown Food Bank" - never Sell or Submit.
  6. In-dialog receipt with a "NOT A SALE" stamp, lot, quantity, standing gain, transfer id, `Donate another`, and a link to the journal copy.
- **Cash gift** stays a separate action with its own receipt line, never mixed with produce.
- **Blocked states:** unsafe lot (`Regrade` / `Dispose`), untraceable (`Rebuild record` / `Dispose`), full intake (`Remind me tomorrow` / another outlet), replay (show the original receipt).
- **Lot status panel:** why a lot cannot be donated, with the recovery action and the lot untouched on refusal.
- **AI cockpit:** a donation job strip with lot, gate results, standing and the non-cash outcome - no celebration.

## Data and server needs

- Project donation eligibility per lot - residue hold day, traceability flag, soundness - and the blocked reason; the engine gates exist but are returned only on refusal.
- Project the intake phase or receiving window and the remaining units (remaining exists; the phase is engine-only).
- Project a cap-aware standing-gain estimate (donation points cap at 100, `community.ts:360-372`).
- Project the durable donation receipt fields (transferId, lotId, productId, quantity, day, standingGain) into a records view; most are already published (`observe-views.ts:2159-2183`), missing transferId and lotId.
- Surface the already-published food-bank distance and bearing in the counterparty row.
- Map the safety codes in `language.ts` with recovery links.
- Keep the NAV neutralisation legible: donated standing books no NAV credit (`scoring.ts:630-653`).

## Accessibility

- The safety checklist uses an icon plus text for every gate.
- The "No cash" guarantee is stated in words at the top of the dialog, not only in fine print.
- Receipts are readable as a list and downloadable as text.
- Standing is shown as a number and a band.
- Reduced motion removes the receipt animation; the record stays.
- There is one clear confirmation button and no accidental sale-like CTA.
- The dialog is keyboard-complete with focus on the first safety chip, fits 360 px with no horizontal overflow, and Donate keeps a 44 px target.
- Axe is clean in the dialog, and the confirm button's accessible name is "Donate to Milltown Food Bank" - it never reads like a sale.

## Player mental model and learnability

- **Prerequisites:** the student can tell a sold lot from an unsellable one and knows what a residue hold is.
- **Likely misconception:** donation is a sale with a discount. A donation gives no cash and no receivable; it gives standing only, and unsafe or untraceable lots are refused.
- **First success:** donate one sound, traceable, unsellable lot and read the receipt stamped "not a sale".
- **Teaching order:** the eligible lot, the safety checklist, the non-cash preview, the receipt, then capacity.
- **Safe practice:** the first donation is a small lot, and a refusal leaves the lot untouched.

## Usability risks

- **Expecting cash from a donation** - prevention: the preview says "No cash. +N standing. Lot removed." at the top; recovery: the receipt repeats it.
- **Donating an unsafe lot** - prevention: the safety chips block on a residue hold or missing traceability; recovery: `Regrade` or `Dispose`.
- **Ignoring intake capacity** - prevention: the card shows the intake meter and the Closed state; recovery: `Remind me tomorrow` or another outlet.
- **Confusing a cash gift with produce** - prevention: separate actions and separate lines; recovery: the donation history lists them apart.
- **A safety chip disabled with no visible reason** - prevention: each blocked chip names its gate in text ("Residue hold until day 6"); recovery: the block links to Regrade or Dispose and leaves the lot untouched.
- **Typing a quantity above today's intake room** - prevention: the field is bounded and shows "120 of 200 accepted today"; recovery: the value clamps with the reason and the reminder option stays available.

## Emotional experience and pacing

- **Before:** the small disappointment of an unsellable lot.
- **During:** a careful safety check.
- **After:** warmth from a genuine gift and a standing gain.
- **Peak and ending:** the receipt with "not a sale" is the ending. Remove the feeling that good food was wasted.

## Juice and feedback moments

- **Donation confirmed** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): the lot leaves inventory and the standing number rises with the receipt; reduced motion: instant receipt; sound: none.
- **Safety gate blocked** (level 1): the chip states the reason and the recovery action; reduced motion: same; sound: none.
- **Standing history entry** (level 1): the timeline gains the donation line; reduced motion: same; sound: none.

## Open questions

- Is standing alone a satisfying reward for a donation?
- Do students distinguish donating produce from donating cash?
- Should the food bank ever show the community benefit beyond the standing number?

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
- [ ] No raw tool name, JSON or lot id appears on the donate dialog; the confirm button says Donate and names the outlet.
- [ ] Quantity is bounded by the lot and today's intake room, unit-labelled, and the standing preview is labelled an estimate until the receipt posts.
- [ ] Every blocked safety chip names its gate in text and offers a recovery action; the lot is untouched on refusal.
- [ ] The receipt renders in-dialog with the "not a sale" stamp and a "Donate another" action.
- [ ] At 360 px the dialog does not overflow horizontally, axe is clean of serious/critical violations, and a test names the replay block.

## Core dependencies (out of scope)

- Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules; the UX presents them.
- The food bank catalog entry is catalog data; the UX reads it.
- No charity narrative beyond the standing mechanic, and no home-life dimension, is simulated.
