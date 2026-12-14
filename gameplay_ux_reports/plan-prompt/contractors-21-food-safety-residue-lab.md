# Food-safety residue lab - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-21-food-safety-residue-lab.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - withdrawal clocks, bulk-tank status, sale-blocked badges and the residue-test tool exist, but there is no residue lab panel, no shared sale-gate badge across outlets, no test result card, no traceability chain view and no apiary block card, so the checkpoint between "the animal looks fine" and "the buyer will take it" is mostly invisible.

## What the prompt asks for

- Show withdrawal clocks and milk-discard timers after a treatment, and test before selling.
- Enforce residue and traceability gates at every sale outlet, not just one.
- Make a positive screen meaningful: milk rejected, the fine posts, and the lot is handled.
- Cover honey too: an unresolved residue issue blocks apiary sales.
- Teach the cost of speed: a sale during withdrawal is refused, not silently accepted.
- Surfaces: animal treatment card with a withdrawal clock, milk tank card with a discard timer, residue lab panel ("Test required / not required", fee, fine), test result card, sale gate badge on every outlet, traceability chain (animal -> lot -> sale), apiary block card.
- Manual: residue test required/outcome tools, herd treatment log, withdrawal status, lot lineage, apiary sale status, ledger test fee and fine lines.
- AI cockpit: a trace of reading a withdrawal clock, deciding to test, handling a positive screen and confirming lineage before a sale, with a decision line recording the gate that blocked or allowed it.
- Failure states: active withdrawal with earliest sale date, positive screen with disposal and retest path, missing lineage link, apiary block fix, insufficient cash for the test, duplicate test with no double charge.
- No outlet bypasses the gate; a caller-supplied "negative" label cannot self-certify.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Withdrawal clock on the animal card | partial | partial | no | `animals-desk.tsx:130-132,574,717`; `herd-plan.ts:276-330`; dairy `dairy-desk.tsx:60-73` |
| Milk tank status and discard timer | partial | partial | no | `dairy-desk.tsx:130-160,234-295`; `dairy-plan.ts:43-67,211-238`; no hours timer |
| Residue lab panel: required/not, fee, fine | no | partial | no | `run_residue_test` `food-safety-residue-lab.ts:55-250`; fee $15 and fine $300 `food-safety.ts:180-188`; no panel |
| Test result card: negative / positive + disposal | partial | partial | no | Generic result banner `action-dialog.tsx:358-380`; persisted result `food-safety-residue-lab.ts:105-125`; no card |
| Sale gate badge on every outlet | no | no | no | Engine gates `food-safety.ts:420-470,955-985`; refusal codes `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` `language.ts:25-26`; no badge |
| Traceability chain animal -> treatment -> lot -> sale | partial | partial | no | `lot-quality.ts:172-193`; `SaleableLotView.traceable/provenanceLotId` `protocol.ts:673-674`; no chain view |
| Apiary block card with fix | no | partial | no | `honeySaleBlocked` `observe-views.ts:1287`; `apiarySaleBlocked` `food-safety.ts:1008-1030`; `clear_honey_residue` tool `food-safety-residue-lab.ts:308-360` |
| Fine posts to the ledger and is inspectable | partial | partial | no | Fine constant `food-safety.ts:180`; ledger posting in the test tool; journal money lines `journal-panel.tsx:290-347` |
| Withdrawal preview before treating | partial | partial | no | Treat hint `hints.ts:22-23`; generic dry-run preview `action-dialog.tsx:249-381`; no dated before/after |
| Duplicate test does not double charge | partial | partial | no | Persisted-result branch `food-safety-residue-lab.ts:105-125`; message only in tool data |
| AI decision line recording the gate | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- No residue lab panel in the dashboard: `run_residue_test` is a specialist tool form, and the required/not-required state, fee and fine are never shown together before the test.
- No shared sale gate badge. Each outlet enforces the gate in the engine (`sharedOutletLotBlock` `food-safety.ts:955`, `finishedGoodSaleBlock` `:420`), but the UI only shows a generic held outcome after the attempt (`outcome-banner.tsx:24-30`, `language.ts:25-26`).
- The milk tank card shows temperature, dump share and withdrawal text, but no big Sellable / Discard / Blocked / Hold status word and no discard-hours bar (`dairy-desk.tsx:130-160`, `dairy-plan.ts:43-67`).
- Traceability is two lines in a lot detail at most (`lot-quality.ts:188-193`); there is no animal -> treatment -> lot -> sale chain with a tick or gap per link.
- The apiary residue block is not surfaced at all: the engine exposes it (`observe-views.ts:1287`, `food-safety.ts:986-1030`) and has a recovery tool (`food-safety-residue-lab.ts:308`), but the Animals/Neighbours desks show nothing.
- Treating an animal shows a generic preview; the dated withdrawal and discard windows are not previewed before the decision (`hints.ts:22-23`).
- Positive-screen and fine events are only journal/inbox text; there is no result card with a disposal action.
- `glossary.ts:141-154` explains PHI and withdrawal, but there is no residue-test, traceability or milk-discard term, and no suggestion or hint nudges a test before sale.

## Proposed UX

- **Treatment card** (Animals desk, on the herd detail): drug, date, route, withdrawal days and a countdown; beneath it a milk-discard bar with hours left. A footer previews the decision before treating: "Milk discard until Day 14; meat withdrawal until Day 24."
- **Milk tank card** (Dairy desk): one large status word (Sellable / Discard / Blocked / Hold) with the reason, the discard hours left, the earliest legal sale date, and the next test date. The existing temperature gauge stays as a secondary line (`dairy-desk.tsx:130-160`).
- **Residue lab panel**: "Test required" or "Not required" for the selected product, the $15 fee, the $300 fine if failed or missing, a sample/lot picker with product names beside ids, and one Run test button. The result is persisted, so reopening the lot shows the earlier result instead of charging twice.
- **Result card**: Negative - "Lot cleared for sale" with the clearance expiry; Positive - "Milk rejected" with a disposal action, the fine line and the retest path.
- **Sale gate badge**: one component reused on every outlet row (grain, milk, meat, honey, direct market): "Residue pass", "Lineage complete" or "Blocked - withdrawal, 6 days left". It uses the same words and icon everywhere, and the blocked state links to the tank or treatment card.
- **Traceability chain**: a list (not only a graphic) animal -> treatment -> lot -> sale, each link with a tick or a named gap ("Lot 12 has no treatment record").
- **Apiary block card** (Animals/Neighbours): "Honey sales blocked: unresolved residue issue in Lot X" with the test or disposal path.
- Primary flow: treat -> clock runs -> tank says Do not sell -> test -> result -> sell or handle -> gate badge clears.
- Progressive disclosure: the badge is always visible; the chain, fee and fine live one click down in the result drawer.

## Data and server needs

- Type the herd withdrawal record (`withdrawal.ticksRemaining`, `daysRemaining`, `blocked`, `product`) instead of reading it as an unknown record (`dairy-plan.ts:124-144`, `herd-plan.ts:276-330`).
- Surface `RESIDUE_TEST_FEE_CENTS` and `RESIDUE_TEST_FINE_CENTS` (`food-safety.ts:180-188`) and the persisted test result on the lot (`withPersistedResidueResults` `:355`, `ResidueTestResult` `:200-275`) in a typed lot view.
- Read `traceabilityComplete(lot)` and `lotSourceHerdIds` (`food-safety.ts:104-138,388`) for the chain; `SaleableLotView` already carries `traceable` and `provenanceLotId` (`protocol.ts:673-674`).
- Expose the apiary residue state (`honeyResidueViolationActive` `food-safety.ts:986`, `apiarySaleBlocked` `:1008-1030`; taint readout `observe.ts:1426-1440`) and the `clear_honey_residue` recovery requirement.
- Return the sale gate decision (allowed or a typed block with reason, remaining days and earliest sale date) from every outlet; the engine already owns the refusal (`sharedOutletLotBlock` `food-safety.ts:955`).
- Disposal costs are engine-owned (`food-safety.ts:597-635`, `disposeRefusedLot` `:701`); the disposal dialog reads them from the result.
- Treatment records come from herd actions; the clock is derived, never manually set.

## Accessibility

- Withdrawal status uses words, days and a progress bar; colour is never the only cue.
- The sale gate badge is identical across outlets with the same vocabulary, so it is learnable once.
- Money in dollars; days and hours written out; lot ids always paired with product names.
- Positive-screen and block messages are announced, and the disposal dialog is focus-trapped.
- Reduced motion removes tank-fill animations; the status text remains.
- The traceability chain is a list for screen readers, not only a diagram.

## Player mental model and learnability

- **Prerequisites:** the student has treated an animal and can read a countdown or a date.
- **Likely misconception:** "she looks healthy, so the milk is fine." The withdrawal clock and milk-discard timer outlast visible recovery, and the tank card says "Do not sell" while they run.
- **First success:** treat an animal, wait out the clock, test the lot and sell it clean with complete lineage.
- **Teaching order:** withdrawal preview before treating -> tank status -> testing -> the sale gate and traceability.
- **Safe practice:** the residue panel shows the clock and gate status at any time, so a student can plan a sale date before treating.

## Usability risks

- **Selling during withdrawal** - prevention: the tank card and the gate badge show the earliest legal sale date; recovery: the refusal names the remaining days and links to the calendar.
- **Ignoring the milk-discard timer** - prevention: the discard bar shows hours left beside the withdrawal days; recovery: the tank status holds the load with the reason.
- **Selling a lot with a broken traceability chain** - prevention: the chain shows a tick or gap on each link; recovery: "Traceability incomplete: Lot 12 has no treatment record. Add the record or discard the lot."
- **Double-testing the same lot** - prevention: the panel shows the earlier result and a zero fee; recovery: no second fee posts.

## Emotional experience and pacing

- **Before:** caution - the animal is better but the milk may not be safe.
- **During:** patience while a clock runs that cannot be hurried.
- **After:** confidence when a negative test clears the lot; responsibility, not shame, when a positive screen rejects the milk.
- **Peak and ending:** the test result card is the peak; the clean sale ticket with complete lineage is the ending. Remove any feeling that speed is rewarded over safety.

## Juice and feedback moments

- **Withdrawal countdown** (level 1): days and discard hours tick down with a progress bar; reduced motion: static numbers; sound: none.
- **Test result** (level 3): the card settles on Negative with "Lot cleared for sale" or Positive with "Milk rejected"; reduced motion: final state; sound: soft chime for negative, none for positive.
- **Sale gate badge** (level 1): the same badge appears on every outlet with the same wording; reduced motion: same; sound: none.
- **Positive screen** (level 2): the tank flips to quarantined and the disposal action appears; reduced motion: instant flip; sound: none.

## Open questions

- Do students plan treatments around market days, or only react after a block?
- Is the traceability chain understandable as a list, or does it need a diagram too?
- Should a positive screen ever be random, or always caused by a visible choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can treat an animal, see the withdrawal clock, wait, test and sell a clean lot.
- [ ] The milk-discard and meat-withdrawal windows are visible before and after treatment.
- [ ] Selling during withdrawal or with a positive screen is refused, not silently accepted.
- [ ] A positive screen rejects the milk, posts the fine and offers a disposal path.
- [ ] A missing traceability link blocks the sale and names the gap.
- [ ] The apiary block prevents honey sales until resolved.
- [ ] Every sale outlet enforces the same gate.
- [ ] Test fees and fines post once and are inspectable in the journal.

## Core dependencies (out of scope)

- Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned; the UX presents their state and gates.
- The full veterinary treatment model is the vet's surface; this prompt only reads its records.
- Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - No residue lab panel in the dashboard: `run_residue_test` is a specialist tool form, and the required/not-required state, fee and fine are never shown together before the test. - still open
  - No shared sale gate badge. Each outlet enforces the gate in the engine (`sharedOutletLotBlock` `food-safety.ts:955`, `finishedGoodSaleBlock` `:420`), but the UI only shows a generic held outcome after the attempt (`outcome-banner.tsx:24-30`, `language.ts:25-26`). - still open
  - The milk tank card shows temperature, dump share and withdrawal text, but no big Sellable / Discard / Blocked / Hold status word and no discard-hours bar (`dairy-desk.tsx:130-160`, `dairy-plan.ts:43-67`). - still open
  - Traceability is two lines in a lot detail at most (`lot-quality.ts:188-193`); there is no animal -> treatment -> lot -> sale chain with a tick or gap per link. - still open
  - The apiary residue block is not surfaced at all: the engine exposes it (`observe-views.ts:1287`, `food-safety.ts:986-1030`) and has a recovery tool (`food-safety-residue-lab.ts:308`), but the Animals/Neighbours desks show nothing. - still open
  - Treating an animal shows a generic preview; the dated withdrawal and discard windows are not previewed before the decision (`hints.ts:22-23`). - still open
  - Positive-screen and fine events are only journal/inbox text; there is no result card with a disposal action. - still open
  - `glossary.ts:141-154` explains PHI and withdrawal, but there is no residue-test, traceability or milk-discard term, and no suggestion or hint nudges a test before sale. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
