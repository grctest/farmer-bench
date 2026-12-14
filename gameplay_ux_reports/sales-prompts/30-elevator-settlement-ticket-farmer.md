# Elevator settlement ticket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The settlement math is genuinely honest - the ticket is built line by line, reconciled to posted cash and refused on variance - and the preview already itemizes base, adjustments, fees and net with estimate stamps, but the player cannot see the final ticket after committing, cannot expand a dockage line into its formula, gets only a text bin-mixing warning with no split verb, and gets no cleaning offer or mismatch review action.

## What the prompt asks for

- The settlement ticket as the centerpiece: every line item readable and adding up.
- Inspection defects visible - moisture, damage, foreign material, test weight - each with its dockage.
- A warning before bin-mixing lots of different quality, showing how mixing changes the ticket.
- A guarantee that the displayed grade, discounts and total agree with what is posted to cash.
- Teaching the player to improve a lot before hauling: dry it, clean it, or keep lots separate.
- An Elevator card with open slots, queue, posted bids and a settle-due badge.
- A Haul and settle flow plus a Settlement ticket panel and a bin-mixing dialog.
- An inspection readout and a lot quality table in Manual.
- A cockpit that shows the model's haul, settle and recompute calls with the lines it expected versus what posted.
- Post-commit final ticket lines, posted amount, journal and inbox; warnings for wet grain, high foreign material and any ticket/posted mismatch.
- The teaching moment: "2% moisture over standard x 1.2% shrink x 500 bu = X bu deducted".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot quality visible before hauling | yes | yes | no | `market-depth.tsx:74-214`; quality lines `lot-quality.ts:37-244` |
| Elevator card with slots, queue, bids, settle badge | partial | partial | no | queue/slots/costs `market-depth.tsx:337-376`; no posted bids or badge |
| Haul and settle flow | yes | yes | no | `haul-settle-wizard.tsx:79-244`; actions `action-catalog.ts:475-501` |
| Inspection readout with defect dockage | partial | partial | no | gauges `market-depth.tsx:217-250`; seeded hidden defect `elevator.ts:763-840` |
| Settlement ticket with itemized lines | partial | partial | no | `SettlementTicketBoard` `market-depth.tsx:397-457`; `settlement-preview.ts:143-190` |
| Ticket total agrees with posted cash | yes | yes | no | engine `elevator.ts:1193-1207`, fail-closed `logistics.ts:1995-2012`; UI badge `settlement-desk.tsx:518-568` |
| Bin-mixing warning before combining | partial | partial | no | text only `market-depth.tsx:164-168`, `haul-settle-wizard.tsx:110-112`; engine `elevator.ts:840-929` |
| Drying or cleaning offer with cost | partial | partial | no | drying text `haul-plan.ts:64-69`; `dry-grain` action `action-catalog.ts:582-587`; no cleaning offer |
| Show-math per line | partial | partial | no | generic key explanations `action-dialog.tsx:266-276`, `settlement-preview.ts:312-360`; no formula |
| Mismatch flagged with review action | partial | partial | no | warning text `action-dialog.tsx:283-330`; review sentence `settlement-desk.tsx:562-567`; no button |
| Final ticket after commit | partial | partial | no | result details expander `journal-panel.tsx:200-224`; inbox raw `manager.ts:186-190` |
| Cockpit expected-vs-posted lines | no | no | no | transcript lists tool names only `protocol.ts:270-277` |
| Journal/inbox link to ticket and receipt | partial | partial | no | `journal-panel.tsx:294-342` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The final ticket is not a surface: after `settle_elevator` confirms, the wizard closes (`haul-settle-wizard.tsx:63-77`), the only repeatable view is the per-result details expander in the journal (`journal-panel.tsx:200-224`) or the raw inbox text (`manager.ts:186-190`), so the "ticket prints" moment has nowhere to print.
- The ticket board is fed only by a preview's `details` (`market-depth.tsx:397-457` via `MarketingSignals`), not by the persisted settlement record; the Settlement desk shows a receipt-shaped subset of fields instead (`settlement-desk.tsx:108-132`).
- Fields are truncated in the record browser: `MAX_FIELDS = 14` (`records.ts:151-152`), so a multi-line ticket loses lines if read through Records.
- Show-math is generic: `explainTicketLine` explains what a key means (`settlement-preview.ts:312-360`), not how it was computed; the prompt's worked example (over-standard points x shrink x bushels) is nowhere.
- Bin mixing is a sentence, not a decision: `mixingWarning` returns text (`lot-quality.ts:246-249`) and there is no `Split` verb in the action catalog or registry, so the player can only proceed or cancel.
- No cleaning path exists in the catalog beside `dry-grain` (`action-catalog.ts:582-587`), and the drying offer shows only the moisture discount, not a cost or an expected grade improvement (`haul-plan.ts:64-69`).
- The rejection/mismatch recovery is incomplete: the engine fails closed with `SETTLEMENT_RECONCILIATION_FAILED` (`logistics.ts:1995-2012`), which is right, but the UI's mismatch card has no `Request review` button and no locked state (`settlement-desk.tsx:518-568`).
- The Elevator card lacks posted bids and a settle-due badge; the queue numbers are present but the next obligation is not.
- Caller price fields (`priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`) are still rendered by the schema-driven form (`action-catalog.ts:1180-1234`) and are silently ignored by the lot path (`logistics.ts:2089-2092`); the player learns this only from the ignoredArgs list.

## Proposed UX

- **Elevator card** (Market): open slots today, queue in hours, posted bid per crop, handling and freight, and a `Settle due tickets (2)` badge that jumps to the ticket inbox.
- **Ticket panel** (right rail in Guided Farm, full page in Manual): header with date, buyer, truck and lot; grouped lines - Base, Quality (moisture shrink, drying, grade, cracked, mixing, mycotoxin, inspection), Fees (handling, freight, queue idle), Net. Each line has a unit and an expander.
- **Per-line math expander**: a plain formula with the actual numbers - "Moisture 16.8% - 15.5% gate = 1.3 pts x 1.2% shrink/pt x 500 bu = 7.8 bu deducted x $4.10 = $31.98" - generated from the engine's own inputs, never recomputed on the client.
- **Bin-mixing dialog**: two grade chips with moisture and grade, the sentence "Mixing grade A and C prices the whole load at C", the lower-grade price impact in dollars, and three verbs: Split, Dry first, Continue at the lower grade.
- **Pre-haul decision strip** on the lot row: `Dry ($X, Y days)` / `Clean ($X)` / `Haul as-is` with the expected ticket delta for each, all estimates.
- **Reconciliation block**: ticket net and posted amount side by side with a `matches` or `mismatch` stamp; on mismatch, a locked settlement, the difference, `Request review`, and `Copy numbers`.
- **Primary flow**: Elevator -> lot quality -> book -> haul -> inspection -> ticket -> expand lines -> settle -> posted receipt -> journal/inbox.

## Data and server needs

- Persist the full `SettlementTicket` (`elevator.ts:929-1040`) on the settlement record and project it to the client as typed lines (`label`, `amountCents`, `kind`), not only as flattened scalars.
- Add `ticketLines` and `postedCents` to the settlement result's `InboxEntryView.details` (`protocol.ts:1179-1189`) - the raw result already carries them (`logistics.ts:2148-2153`).
- Provide a formula-expansion field per line from the engine (inputs and arithmetic string), so the client never invents the math.
- Expose inspection inputs and outcomes (moisture, damage, foreign material, test weight, defect rate, dockage) on the lot and ticket views; `inspectionDefectReveal` (`elevator.ts:763-840`) already computes them.
- Add a `split_lot` tool (or expose the existing lot-merge provenance) so the mixing dialog's `Split` verb is real; today only the dockage is computed (`elevator.ts:371-390`).
- Surface a `Request review` route or marker on the session so the button is not a dead end.
- Keep `priceCentsPerBu` and friends out of `deriveInputs` for `settle_elevator` (`action-catalog.ts:1180-1234`) or mark them read-only with the reason.

## Accessibility

- Keyboard path: Elevator -> lot -> Book -> Haul -> Ticket -> expand line -> Settle; focus moves to the printed ticket and its summary.
- The ticket is a semantic table with a text summary ("You delivered 500 bu, lost 12 bu to moisture, grade 2 discount 8c/bu, net $...").
- Grades use text labels; dockage shows both percentage and bushels; numbers align in tabular columns.
- The bin-mixing dialog is reachable without colour, and the lower-grade consequence is spoken, not tinted.
- Reduced motion disables the probe and print animations; the final ticket is complete at once.
- Mode labels stay visible: `Guided Farm` by the card, `Manual` + `Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a lot and can read moisture and quantity on a lot card.
- **Likely misconception:** the posted bid is what you get. Inspection defects and moisture shrink deduct from it, line by line, on the ticket.
- **First success:** haul one load, watch inspection assign a grade, and read a ticket whose lines sum to the total.
- **Teaching order:** lot quality -> booking -> inspection and grade -> dockage lines -> settling -> drying or cleaning before hauling.
- **Safe practice:** a simple first ticket with only moisture and grade; `Show math` expands any line before settling; a rejected load stays with the player.

## Usability risks

- **Bin-mixing lots of different quality** - prevention: the dialog states the whole load prices at the lower grade and shows the dollar consequence; recovery: `Split`, `Dry first`, or `Continue at the lower grade`.
- **Not drying before hauling** - prevention: "Moisture 16.8% - drying recommended" with the drying cost and expected shrink; recovery: dry first, or accept the repriced ticket with both numbers shown.
- **Assuming ticket total equals posted cash** - prevention: the total and posted amount are shown together on the receipt; recovery: a mismatch locks settlement with `Request review` and both numbers side by side.
- **Reading grade discounts as arbitrary** - prevention: an expandable formula with real inputs; recovery: the math stays on the ticket after settling.

## Emotional experience and pacing

- **Before:** anticipation - the scale house is the moment of truth.
- **During:** focused attention on the probe and the grader.
- **After:** satisfaction when the math is honest; fair frustration when a defect costs money but is explained.
- **Peak and ending:** the ticket printing is the peak; settling it and seeing cash post is the ending. Remove suspicion: every line adds up and the total matches.

## Juice and feedback moments

- **Inspection probe** (level 2): each defect gauge fills in turn with its grade implication; reduced motion: static gauges; sound: none.
- **Ticket prints** (level 3, first settlement only): line items stamp down in order and the net counts to the settled value; reduced motion: full ticket at once; sound: dot-matrix print, opt-in.
- **Bin-mixing warning** (level 1): two grade chips meet and the warning shows the lower-grade price; reduced motion: static chips; sound: none.
- **Mismatch flag** (level 2): the two numbers highlight side by side on a locked settlement; reduced motion: same; sound: none.

## Open questions

- Do students learn dockage better from the ticket or from the pre-haul estimate?
- Is a grade letter or a defect list more motivating before hauling?
- How much of the ticket should be visible before settling versus after?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Lot quality is visible before a haul is booked.
- [ ] Inspection reveals defects and changes the grade the elevator uses.
- [ ] Bin-mixing is warned about before the load is combined, with the grade consequence.
- [ ] Every ticket line item is labeled and the lines sum to the total.
- [ ] The ticket total equals the amount posted to cash or receivables.
- [ ] Drying or cleaning offers a cost and an expected improvement before the player chooses.
- [ ] A rejected load stays with the player, with the reason and a next step.
- [ ] The result links to the ticket and receipt from the journal/inbox.

## Core dependencies (out of scope)

- Grading standards, dockage tables, moisture shrink, drying physics and handling fees are engine and catalog calibration (`elevator.ts:929-1040`).
- Elevator capacity and queue behavior belong to the logistics system (`elevator.ts:563-700`).
- The exact numeric bases are engine truth; the UI's job is to display and reconcile them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The final ticket is not a surface: after `settle_elevator` confirms, the wizard closes (`haul-settle-wizard.tsx:63-77`), the only repeatable view is the per-result details expander in the journal (`journal-panel.tsx:200-224`) or the raw inbox text (`manager.ts:186-190`), so the "ticket prints" moment has nowhere to print.
  - The ticket board is fed only by a preview's `details` (`market-depth.tsx:397-457` via `MarketingSignals`), not by the persisted settlement record; the Settlement desk shows a receipt-shaped subset of fields instead (`settlement-desk.tsx:108-132`).
  - Fields are truncated in the record browser: `MAX_FIELDS = 14` (`records.ts:151-152`), so a multi-line ticket loses lines if read through Records.
  - Show-math is generic: `explainTicketLine` explains what a key means (`settlement-preview.ts:312-360`), not how it was computed; the prompt's worked example (over-standard points x shrink x bushels) is nowhere.
  - Bin mixing is a sentence, not a decision: `mixingWarning` returns text (`lot-quality.ts:246-249`) and there is no `Split` verb in the action catalog or registry, so the player can only proceed or cancel.
  - No cleaning path exists in the catalog beside `dry-grain` (`action-catalog.ts:582-587`), and the drying offer shows only the moisture discount, not a cost or an expected grade improvement (`haul-plan.ts:64-69`).
  - The rejection/mismatch recovery is incomplete: the engine fails closed with `SETTLEMENT_RECONCILIATION_FAILED` (`logistics.ts:1995-2012`), which is right, but the UI's mismatch card has no `Request review` button and no locked state (`settlement-desk.tsx:518-568`).
  - The Elevator card lacks posted bids and a settle-due badge; the queue numbers are present but the next obligation is not.
  - Caller price fields (`priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`) are still rendered by the schema-driven form (`action-catalog.ts:1180-1234`) and are silently ignored by the lot path (`logistics.ts:2089-2092`); the player learns this only from the ignoredArgs list.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the settlement desk, ticket board and the `MAX_FIELDS = 14` record cap exist (`records.ts:165`); line numbers drifted from the report.
