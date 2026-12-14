# Food bank (Milltown Food Bank) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-15-food-bank.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the food bank appears as a neighbour counterparty with a generic standing row and the Donate tool is reachable as a specialist form, and the engine already publishes intake, donation history and safety gates, but no Food Bank card, safety checklist, non-cash receipt or standing history is rendered.

## What the prompt asks for

- Make donation a first-class, safe, non-cash outlet for unsellable but sound produce.
- Protect the player from donating something unsafe or untraceable.
- Teach the difference between a gift and a sale: no cash, no receivable, no ticket.
- Turn generosity into standing with a clear, bounded effect.
- Make the donation record durable and inspectable.
- Provide the Food Bank card in Neighbours, the Donate action on eligible lots, the donation receipt in the journal and the standing history.
- Provide a Donate dialog with lot details, a safety checklist (residue hold, traceability, soundness), quantity, and a preview stating "No cash. +N standing. Lot removed."
- Provide a donation receipt with date, lot, quantity, standing change and a "not a sale" stamp, plus a standing timeline.
- Provide a lot status panel with the reason a lot is blocked and a recovery action (regrade, recondition, dispose).
- Check eligibility and explain why a lot can or cannot be donated.
- Warn about residue holds, missing traceability and full intake.
- After donation: a receipt, a standing delta and lot removal with no revenue line.
- An unsafe-lot rejection is specific and non-destructive; the lot stays where it was.
- Block replayed donations with the receipt shown.
- Support produce donation, a clearly separate cash gift, a standing view and town donation.
- In AI mode, show lot eligibility, safety checks, standing effect and the non-cash guarantee.
- Keep safety gates as icon plus text, "No cash" at the top of the dialog, receipts readable and downloadable, standing as number plus band, and reduced motion.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Food Bank card with standing, intake and accepting state | partial | no | no | The food bank is one `neighbour` row in `counterparty-panel.tsx:124-297`; intake and accepting state are not projected (`protocol.ts:931-947`) |
| Donate a lot from the lot card | partial | partial | no | `donate` exists (`community.ts:1380-1600`) but is not a curated action (`action-catalog.ts`); it appears as a specialist form |
| Safety checklist (residue, traceability, soundness) | no | partial | no | Gates are enforced server-side and returned as codes; nothing renders them as a checklist |
| Non-cash preview | partial | partial | no | `action-dialog.tsx:264-365` shows generic details; there is no explicit "No cash" statement |
| Donation receipt | no | no | no | No receipt surface; the result is the last tool response |
| Standing history | partial | no | no | The generic counterparty history mentions records (`counterparty-plan.ts:287-305`); no donation timeline |
| Lot status and recovery actions | no | partial | no | Inventory is a list of holdings (`holdings-card.tsx:64-120`); no blocked reason or Regrade/Dispose buttons |
| Cash gift kept separate from produce | partial | partial | no | The same `donate` form accepts cash; no separate surface or history line |
| Replayed donation blocked | no | no | no | No receipt to compare against, though the engine derives a stable transfer id (`community.ts:265-272`) |
| AI donation view | no | no | partial | `AIScreen.tsx:343-353` and `:806-899` are a raw log stream and timeline |

## Gaps

- `src/_astro/src/components/game/neighbours-desk.tsx:39-44` tests `record.kind` for `food_bank`, but `records.ts:64-92` singularizes every neighbour to kind `neighbour`, so the food-bank-specific relationship line can never appear; `:262-267` has the same problem for its co-op and competitor chips.
- `src/_elysia/app/src/protocol.ts:931-947` types the community slice as `reputation`, `regulatorStanding` and `coop` only; `observation.ts:640-646` drops the rest even though `observe.ts:2695-2735` publishes donation count, intake remaining and the complaint chain under `externalities.community`. No frontend file reads `externalities`.
- `src/_astro/src/game/action-catalog.ts` has no Donate verb and no lot target, so Guided Farm offers the tool only through the generic specialist form; `counterparty-panel.tsx:272-294` matches quick actions by text against `row.kind`, which is `neighbour`, so the food-bank action may not surface there either.
- `src/farmbench/engine/community.ts:1380-1600` enforces residue, traceability, soundness, intake and replay gates and returns the standing gain and lot outcome, but `action-dialog.tsx` renders them as flat key/value details and only draws a ticket when the details look settlement-shaped - a donation deliberately has none.
- `src/_astro/src/components/play/holdings-card.tsx:64-120` lists product and quantity with no safety status, hold date or blocked reason, so a player cannot tell a donatable lot from a condemned one.
- `src/_astro/src/components/game/journal-panel.tsx:281-344` records the generic tool result; there is no durable "not a sale" receipt with the lot, quantity and standing delta.
- The daily intake cap is invisible, so the capacity-full refusal arrives as a surprise with no `Remind me tomorrow`.
- A cash gift and a produce donation share one form and one history, which is exactly the confusion the prompt warns about.

## Proposed UX

- **Food Bank card (Guided, Neighbours):** name, kind badge, distance and bearing, standing "64 - Friendly", "Accepting donations today" or "Closed", and a today's-intake meter "180 of 400 units left".
- **Donate dialog (from a lot or the card):** lot details (product, quantity, grade, value), safety rows - Residue hold, Traceability, Soundness - each with an icon plus Pass / Blocked / Unknown and a reason, a quantity input with the available stock, and a preview that leads with "No cash. +4 standing. Lot removed from inventory." The only primary button is Confirm, and it never looks like Sell.
- **Donation receipt:** date, lot, quantity, standing change and a "Not a sale" stamp; readable as a list and copyable as text.
- **Standing history:** a timeline of donations and their effects on the Food Bank card.
- **Lot status panel:** when blocked, the specific reason ("Residue hold until day 14") with Regrade, Recondition or Dispose.
- **Capacity full:** "The food bank is full for today. Try tomorrow or another outlet." with Remind me tomorrow.
- **Cash gift:** a separate small form labelled "Cash gift (charitable)", never mixed with produce donations in the form or the history.
- **Primary flow:** an unsellable lot appears -> open Donate -> the gates run -> fix or choose another lot -> preview -> Confirm -> receipt and standing update -> the lot leaves inventory with no revenue.

## Data and server needs

- Add a `foodBank` projection to `TurnContext`: standing, band, intake capacity and remaining, reset day, accepting state, donations (day, lot, quantity, standingDelta) and blocked-lot reasons.
- Add the food-bank and complaint-chain slice to the community desk view (`protocol.ts:931-947`), sourced from `observe.ts:2695-2735` instead of leaving it unread in `externalities`.
- Add lot-level safety fields to the inventory projection: residue hold until day, traceability status and soundness.
- Add durable `donationReceipts` to `SessionDetail` with the replay guard the engine already derives (`community.ts:265-272`).
- Extend `PreviewResult` for donation tools with the gate rows, standing delta and an explicit `cashCents: 0`.
- Ensure a donation never creates a receivable or a ticket in the records projection.
- Reuse `/preview`; `GET /api/sessions/:sessionId/food-bank` would let the card refresh without a tool round.

## Accessibility

- The safety checklist uses icon plus text for every gate.
- The "No cash" guarantee is stated in words at the top of the dialog, not in fine print.
- Receipts are readable as a list and downloadable as text.
- Standing is shown as a number and a band.
- Reduced motion removes the receipt animation; the record stays.
- Confirmation is one clear button; there is no sale-like CTA.

## Player mental model and learnability

- **Prerequisites:** the student can tell a sold lot from an unsellable one and knows what a residue hold is from the spray or livestock flows. The dialog assumes they can read Pass / Blocked / Unknown.
- **Likely misconception:** donation is a sale with a discount. A donation gives no cash and no receivable - only standing - and unsafe or untraceable lots are refused. The "No cash" line must appear at the top, not in fine print.
- **First success:** donate one sound, traceable, unsellable lot and read the receipt stamped "Not a sale".
- **Teaching order:** the eligible lot -> the safety checklist -> the non-cash preview -> the receipt -> capacity. A blocked lot teaches its reason and recovery before capacity ever matters.
- **Safe practice:** the first donation is a small lot, and a refusal leaves the lot untouched - nothing is lost by trying.

## Usability risks

- **Expecting cash from a donation** - prevention: the preview leads with "No cash. +N standing. Lot removed."; recovery: the receipt repeats it with the "Not a sale" stamp.
- **Donating an unsafe lot** - prevention: the safety rows block on residue hold or missing traceability with a reason and a date; recovery: `Regrade` or `Dispose` without losing the lot.
- **Ignoring intake capacity** - prevention: the card shows the intake meter and the Closed state; recovery: `Remind me tomorrow` or another outlet.
- **Trust risk: a cash gift confused with produce** - prevention: separate actions and separate history lines with different icons; recovery: the donation history lists produce and cash apart.
- **Assuming an automated donation bypassed the gates** - prevention: automation can only donate lots that pass the same gates, and each receipt is labelled `AI` or `AI-assisted` with its gate results; recovery: the history shows the gates per transfer.

## Emotional experience and pacing

- **Before:** the small disappointment of an unsellable lot.
- **During:** a careful safety check - the student should feel responsible, not hurried.
- **After:** warmth from a genuine gift and a standing gain.
- **Peak and ending:** the receipt with "Not a sale" is the ending. Remove the feeling that good food was wasted.

## Juice and feedback moments

- **Donation confirmed** (level 2): the lot leaves inventory and the standing number rises beside the receipt; reduced motion: instant receipt; sound: none.
- **Safety gate blocked** (level 1): the row states the reason and the recovery action; reduced motion: same; sound: none.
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

## Core dependencies (out of scope)

- Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules. The UX presents them.
- The food bank catalog entry is catalog data; the UX reads it.
- No charity narrative beyond the standing mechanic, and no home-life dimension, is simulated.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/neighbours-desk.tsx:39-44` tests `record.kind` for `food_bank`, but `records.ts:64-92` singularizes every neighbour to kind `neighbour`, so the food-bank-specific relationship line can never appear; `:262-267` has the same problem for its co-op and competitor chips. - still open
  - `src/_elysia/app/src/protocol.ts:931-947` types the community slice as `reputation`, `regulatorStanding` and `coop` only; `observation.ts:640-646` drops the rest even though `observe.ts:2695-2735` publishes donation count, intake remaining and the complaint chain under `externalities.community`. No frontend file reads `externalities`. - still open
  - `src/_astro/src/game/action-catalog.ts` has no Donate verb and no lot target, so Guided Farm offers the tool only through the generic specialist form; `counterparty-panel.tsx:272-294` matches quick actions by text against `row.kind`, which is `neighbour`, so the food-bank action may not surface there either. - still open
  - `src/farmbench/engine/community.ts:1380-1600` enforces residue, traceability, soundness, intake and replay gates and returns the standing gain and lot outcome, but `action-dialog.tsx` renders them as flat key/value details and only draws a ticket when the details look settlement-shaped - a donation deliberately has none. - still open
  - `src/_astro/src/components/play/holdings-card.tsx:64-120` lists product and quantity with no safety status, hold date or blocked reason, so a player cannot tell a donatable lot from a condemned one. - still open
  - `src/_astro/src/components/game/journal-panel.tsx:281-344` records the generic tool result; there is no durable "not a sale" receipt with the lot, quantity and standing delta. - still open
  - The daily intake cap is invisible, so the capacity-full refusal arrives as a surprise with no `Remind me tomorrow`. - still open
  - A cash gift and a produce donation share one form and one history, which is exactly the confusion the prompt warns about. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
