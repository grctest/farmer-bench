# Food-safety residue lab - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-21-food-safety-residue-lab.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already enforces withdrawal windows, per-lot residue gates, traceability, apiary holds, a $15 test fee and a $300 fine, and the dashboard has withdrawal clocks, a shared sale-gate banner across four outlets and a curated residue-test action, but there is no residue lab panel, result card, traceability chain or apiary block card, so the "checkpoint between looks fine and buyer will take it" is never shown.

## What the prompt asks for

- See withdrawal clocks and milk-discard timers after treatment, and test before selling.
- Enforce residue and traceability gates at every sale outlet, not just one.
- Make a positive screen meaningful: milk rejected, the fine posts, and the lot is handled.
- Cover honey too: an unresolved residue issue blocks apiary sales.
- Teach the cost of speed: a sale during withdrawal is refused, not silently accepted.
- Guided Farm: an animal treatment card with a withdrawal clock, a milk tank card with a discard timer, a Residue lab panel (`Test required / not required`, fee and fine), a test result card, a sale gate badge on every outlet, a traceability chain (animal -> lot -> sale) and an apiary block card.
- Manual: residue test required/outcome tools, herd treatment log, withdrawal status, lot lineage, apiary sale status, ledger test fee and fine lines.
- AI cockpit: a trace of reading a clock, deciding to test, handling a positive screen and confirming lineage before a sale, with a gate decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Withdrawal clock after treatment | partial | partial | partial | Dairy badge and text (`dairy-desk.tsx:64-80,137-144`); herd clock section (`animals-desk.tsx:1818-1822,1973-1974`); hive withdrawal (`apiary-plan.ts:380-385`). |
| Milk tank card with status and reason | partial | partial | no | Tank temperature gauge (`dairy-desk.tsx:154-176`); milk hold days (`dairy-desk.tsx:247-253`); no `Sellable / Discard / Blocked / Hold` card. |
| Milk-discard timer in hours | partial | partial | no | Dump share text (`dairy-desk.tsx:57-62,178-180`); withdrawal is in days or ticks (`dairy-desk.tsx:69-76`), not discard hours. |
| Residue test before sale | partial | partial | partial | `Run a residue test` (`action-catalog.ts:904-908`); `run_residue_test` (`food-safety-residue-lab.ts:55`); `get_residue_status` is uncurated (`quotes.ts:818`). |
| Test required / not required, fee, fine | no | no | no | `residueTestRequired` (`food-safety.ts:49`); fee $15 (`food-safety.ts:188`); fine posts to the ledger (`food-safety-residue-lab.ts`); no panel shows either. |
| Result card with next step | partial | no | no | Result data (`food-safety-residue-lab.ts:238-252`); only a generic settlement ticket (`action-dialog.tsx:983-1050`). |
| Sale gate badge on every outlet | partial | partial | partial | Shared banner (`sale-gate-banner.tsx:35-99`) in dairy (`dairy-desk.tsx:147`), animals (`animals-desk.tsx:1890,2010`), florist (`florist-bench.tsx:296`) and the grain wizard (`grain-sale-wizard.tsx:157`); honey has no badge. |
| Traceability chain | no | no | no | `traceabilityComplete` (`food-safety.ts:388`); the herd gate admits it is not published per herd (`herd-plan.ts:897-903`); the lot-quality line is a single warning (`lot-quality.ts:188-190`). |
| Apiary block card | no | no | no | `apiarySaleBlocked` (`food-safety.ts:1008`); honey block in the harvest and market paths (`apiary-harvest.ts:43-55`; `market-channels.ts:964-974`); `clear_honey_residue` is uncurated (`food-safety-residue-lab.ts:308`). |
| Disposal path on a positive screen | no | partial | no | `disposeRefusedLot` (`food-safety.ts:701`); no card offers it. |
| Duplicate test without a second charge | partial | partial | no | Persisted-result short-circuit (`food-safety-residue-lab.ts:118-130`); only discovered. |
| Treatment preview with earliest sale date | no | no | no | Treatment action is generic (`action-catalog.ts:411-417`); no withdrawal preview in `animal-care-wizard.tsx`. |
| AI decision line on the blocking gate | no | no | partial | Generic trace rows (`decision-trace-panel.tsx:44-60`); `run_residue_test` maps to `pest` (`decision-trace.ts:63`). |

## Gaps

- No residue lab panel: `Test required / not required`, the $15 fee, the fine risk, a lot picker and a `Run test` button do not exist; `run_residue_test` is a specialist form where `lotId` and `testKind` are typed by hand (`food-safety-residue-lab.ts:66-84`), and the curated action carries no picker (`action-catalog.ts:904-908`).
- No result card: the tool returns result, fee, fine and outcome (`food-safety-residue-lab.ts:238-252`), but the player sees a generic settlement ticket with no "Lot cleared for sale" or "Milk rejected" and no disposal action.
- No traceability chain view: the sale gate openly says traceability is published per saleable lot, not per herd (`herd-plan.ts:897-903`), and no outlet draws animal -> treatment -> lot -> sale with a tick or gap per link.
- No apiary block card: the honey block is enforced in the harvest and market paths (`apiary-harvest.ts:43-55`; `market-channels.ts:964-974`) but the Apiary desk renders only hive needs, and `clear_honey_residue` has no curated action.
- The tank card is a thermometer, not a status: no big `Sellable / Discard / Blocked / Hold` word with the reason and the next test date; a disease hold appears only as days left (`dairy-desk.tsx:247-253`).
- Gate coverage is uneven: dairy, animals, florist and the grain wizard share `SaleGateBanner`, but honey, meat and general market outlets show no gate badge with the same vocabulary.
- The fine is invisible as a concept: it posts to the fines account and records a violation with no card explaining why, the amount or how to avoid it.
- No earliest-legal-sale line before treating; withdrawal clocks appear after the action, not as a treatment preview.
- No duplicate-test reassurance in the form: the no-double-charge behaviour is only discovered.
- `get_residue_status` (`quotes.ts:818`) is a read-only tool with no curated entry, so a lot's test state and lineage cannot be inspected from a button.
- `RESIDUE_HOLD_ACTIVE` and `RESIDUE_REJECTED` have copy (`language.ts:345-347`), but the fine, disposal and apiary-block outcomes have no specific player copy.
- `AIScreen`: the trace lists `run_residue_test` as a tool name with no gate or clock behind the decision.

## Proposed UX

- **Treatment card (animal):** drug, date, route, withdrawal days and milk-discard hours as two countdowns; before confirming a treatment, a preview "Milk discard until Day 14; meat withdrawal until Day 24; earliest sale Day 21".
- **Milk tank card:** one status word (`Sellable` / `Discard` / `Blocked` / `Hold`) with the reason, the next test date and the bulk-tank temperature beside it.
- **Residue lab panel:** `Test required` or `Not required` per lot, the $15 fee, the fine if failed or missing, a lot picker with product names, a test-kind choice and `Run test`.
- **Result card:** Negative - "Lot cleared for sale" with the clearance date; Positive - "Milk rejected", the disposal action and the fine line, explained without shaming.
- **Traceability chain:** a list animal -> treatment -> lot -> sale with a tick or gap per link and the exact missing link named.
- **Sale gate badge:** the same badge and vocabulary on every outlet - grain, milk, meat, honey, market - with `Blocked`, `Check`, `Clear` or `Not checked`.
- **Apiary block card:** "Honey sales blocked: unresolved residue issue in colony X" with the test or disposal path and the clear action.
- **Fine card:** what happened, the amount, the violation recorded and how to prevent a repeat.
- **Test receipt (in-dialog):** result, fee charged, clearance expiry (or the fine and disposal action) and the next legal action, with `View traceability` and `Done`.
- Primary flow: treat -> read clocks -> wait -> test -> read result -> dispose or sell -> lineage checked at the outlet.

## Data and server needs

- Add a `residue` desk projection: per lot the product, `residueTestRequired`, persisted result (tested day, passed, reason), hold-until, traceability complete or missing link, and the outlet block; per herd the withdrawal windows and milk-discard hours; per apiary the honey block; the posted test fees and fines.
- Project `get_residue_status` (`quotes.ts:818`) into `TurnContext` instead of recomputing in the browser.
- Extend the shared `SaleGateView` to honey, meat and market outlets from `sharedOutletLotBlock` (`food-safety.ts:955`) so every outlet speaks one vocabulary.
- Carry the earliest legal sale date and the discard-until date from `lotWithdrawalProbe` (`food-safety.ts:138`) into the treatment preview.
- Map `WITHDRAWAL_ACTIVE`, `MILK_HOLD`, `TRACEABILITY_INCOMPLETE`, `HONEY_WITHDRAWAL_ACTIVE` and `LOT_REFUSED` to specific copy with the next action (`language.ts:71-72,345-347`).
- Curate `run_residue_test`, `cancel_residue_test`, `clear_honey_residue` and `get_residue_status` as actions with lot and colony prefills.

## Accessibility

- Withdrawal status uses words, days and a progress bar; colour is never the only cue.
- The sale gate badge keeps the same vocabulary on every outlet.
- Money in dollars; days and hours written out; lot ids paired with product names.
- Positive-screen and block messages are announced, and the disposal dialog is focus-trapped.
- Reduced motion removes tank-fill animations; the status text remains.
- The traceability chain is a list for screen readers, not only a graphic.
- The test form and disposal dialog are keyboard operable: focus lands on the lot picker, the disposal choice is a radio group, Escape closes with a discard guard, and focus returns to the result card.
- At 360 px the tank card, countdown bars and traceability list stack in one column with no horizontal overflow, and `Run test` and the disposal actions are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has treated an animal and can read a countdown or a date.
- **Likely misconception:** "she looks healthy, so the milk is fine." The withdrawal clock and milk-discard timer outlast visible recovery, and the tank card says `Do not sell` while they run.
- **First success:** treat an animal, wait out the clock, test the lot, and sell it clean with complete lineage.
- **Teaching order:** the withdrawal preview before treating, the tank status, testing, then the sale gate and traceability.
- **Safe practice:** the residue panel shows the clock and the gate at any time, so a sale date can be planned before treating.

## Usability risks

- **Selling during withdrawal** - prevention: the tank card and the sale gate badge show the earliest legal sale date; recovery: the refusal names the remaining days and links to the calendar.
- **Ignoring the milk-discard timer** - prevention: the discard bar sits beside the withdrawal days; recovery: the tank status holds the load with the reason.
- **Selling a lot with a broken traceability chain** - prevention: the chain shows a tick or gap on each link; recovery: "Traceability incomplete: Lot 12 has no treatment record. Add the record or discard the lot."
- **Double-testing the same lot** - prevention: a duplicate test shows the earlier result in the form; recovery: no second fee posts.
- **Trust risk - a cleared test read as permanent** - prevention: the clearance carries its test date and expiry, and the persisted result is labelled with the day it was run; recovery: the outlet gate re-checks at sale.
- **A countdown read as zero when it is unknown** - prevention: a missing or not-yet-computed clock says "not measured yet" with its source, never "0 days"; recovery: the treatment card links to the herd record that drives it.

## Emotional experience and pacing

- **Before:** caution - the animal is better but the milk may not be safe.
- **During:** patience while a clock runs that cannot be hurried.
- **After:** confidence when a negative test clears the lot; responsibility, not shame, when a positive screen rejects the milk.
- **Peak and ending:** the test result card is the peak; the clean sale ticket with complete lineage is the ending. Remove any feeling that speed is rewarded over safety.

## Juice and feedback moments

- **Withdrawal countdown** (level 1): days and discard hours tick down with a progress bar; reduced motion: static numbers; sound: none.
- **Test result** (level 3, milestone): the card settles on Negative with "Lot cleared for sale" or Positive with "Milk rejected"; reduced motion: final state; sound: soft chime for negative, none for positive.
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
- [ ] No raw tool name, status code or JSON appears on the lab; lot ids are always paired with a product name.
- [ ] The test form shows the fee and cash after before the charge, and the result lands in an in-dialog receipt.
- [ ] Withdrawal days and discard hours carry their units and are never shown as a bare number.
- [ ] The sale gate is one shared badge with one vocabulary at every outlet.
- [ ] A 360 px render of the result card has no horizontal overflow, and axe reports no serious or critical violations with the disposal dialog open.

## Core dependencies (out of scope)

- Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned (`food-safety.ts:49-1031`); the UX presents their state and gates.
- The full veterinary treatment model is the vet's surface; this prompt only reads its records.
- Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change.
