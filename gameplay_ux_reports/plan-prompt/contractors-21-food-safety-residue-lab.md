# Food-safety residue lab - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The engine already enforces withdrawal windows, per-lot residue gates, traceability, apiary holds, a $15 test fee and a residue fine, and the dashboard has withdrawal clocks, a shared sale-gate banner across four outlets and a curated residue-test action, but there is no residue lab panel, result card, traceability chain or apiary block card, so the "checkpoint between looks fine and buyer will take it" is never shown. Since the previous report no player-facing gap has been fixed: `run_residue_test` is still a specialist form whose `lotId` and `testKind` are typed by hand (`src/farmbench/tools/registry/food-safety-residue-lab.ts:184-206`), the milk tank is still a thermometer plus a days-left hold (`src/_astro/src/components/game/dairy-desk.tsx:155-177,248-257`), and the honey hold is still enforced only as an error in the harvest and market paths (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`; `src/farmbench/tools/registry/market-channels.ts:963-978`). What moved is small: the shared `SaleGateBanner` now names four statuses in one vocabulary (`Blocked`, `Check`, `Clear`, `Not checked`) and renders withdrawal, milk-hold and PHI clocks (`src/_astro/src/components/game/sale-gate-banner.tsx:16-38,66-110`), and it is mounted in dairy, animals, florist and the grain wizard (`dairy-desk.tsx:148`; `src/_astro/src/components/game/animals-desk.tsx:1998,2118`; `src/_astro/src/components/game/florist-bench.tsx:304`; `src/_astro/src/components/game/grain-sale-wizard.tsx:165`).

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
| Withdrawal clock after treatment | partial | partial | partial | Milk-room withdrawal text and badge (`src/_astro/src/components/game/dairy-desk.tsx:65-82,136-145`); herd withdrawal clock (`src/_astro/src/components/game/animals-desk.tsx:910-924`); hive withdrawal (`src/_astro/src/game/apiary-plan.ts:372-380`). |
| Milk tank card with status and reason | partial | partial | no | Tank temperature gauge and teaching bands (`dairy-desk.tsx:155-177`); milk hold days (`dairy-desk.tsx:248-257`); no `Sellable / Discard / Blocked / Hold` card. |
| Milk-discard timer in hours | partial | partial | no | Dump share text (`dairy-desk.tsx:58-63,179-183`); withdrawal is shown in days or ticks (`dairy-desk.tsx:65-82`), not discard hours. |
| Residue test before sale | partial | partial | partial | `Run a residue test` (`src/_astro/src/game/action-catalog.ts:907-913`); `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:184-206`); `get_residue_status` is uncurated (`src/farmbench/tools/registry/quotes.ts:815-825`). |
| Test required / not required, fee, fine | no | no | no | `residueTestRequired` (`src/farmbench/engine/food-safety.ts:45-51`); fee $15 (`food-safety.ts:239`); fine posts to the ledger (`food-safety-residue-lab.ts:304-360`); no panel shows either. |
| Result card with next step | partial | no | no | Result data (`src/farmbench/tools/registry/food-safety-residue-lab.ts:264-280,368-380`); only a generic settlement ticket in the action dialog. |
| Sale gate badge on every outlet | partial | partial | partial | Shared banner (`src/_astro/src/components/game/sale-gate-banner.tsx:48-110`) in dairy (`dairy-desk.tsx:148`), animals (`animals-desk.tsx:1998,2118`), florist (`florist-bench.tsx:304`) and the grain wizard (`grain-sale-wizard.tsx:165`); honey has no badge. |
| Traceability chain | no | no | no | `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:432-449`); the herd gate admits it is not published per herd (`src/_astro/src/game/herd-plan.ts:899-905`); the lot-quality line is a single warning (`src/_astro/src/game/lot-quality.ts:190-191`). |
| Apiary block card | no | no | no | `apiarySaleBlocked` (`src/farmbench/engine/food-safety.ts:1024-1039`); honey block in the harvest and market paths (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`; `src/farmbench/tools/registry/market-channels.ts:963-978`); `clear_honey_residue` is uncurated (`food-safety-residue-lab.ts:444-446`). |
| Disposal path on a positive screen | no | partial | no | `disposeRefusedLot` (`src/farmbench/engine/food-safety.ts:739`); no card offers it for a residue rejection. |
| Duplicate test without a second charge | partial | partial | no | Persisted-result short-circuit (`src/farmbench/tools/registry/food-safety-residue-lab.ts:244-263`); only discovered. |
| Treatment preview with earliest sale date | no | no | no | Treatment action is generic (`src/_astro/src/game/action-catalog.ts:411-420`); no withdrawal preview in `animal-care-wizard.tsx`. |
| AI decision line on the blocking gate | no | no | partial | Generic trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:48-57`); `run_residue_test` maps to `pest` (`src/_astro/src/game/decision-trace.ts:65`). |

## Gaps

- No residue lab panel: `Test required / not required`, the $15 fee, the fine risk, a lot picker and a `Run test` button do not exist; `run_residue_test` is a specialist form where `lotId` and `testKind` are typed by hand (`src/farmbench/tools/registry/food-safety-residue-lab.ts:193-206`), and the curated action carries no picker (`src/_astro/src/game/action-catalog.ts:907-913`).
- No result card: the tool returns result, fee, fine and outcome (`src/farmbench/tools/registry/food-safety-residue-lab.ts:264-280,368-380`), but the player sees a generic settlement ticket with no "Lot cleared for sale" or "Milk rejected" and no disposal action.
- No traceability chain view: the sale gate openly says traceability is published per saleable lot, not per herd (`src/_astro/src/game/herd-plan.ts:899-905`), and no outlet draws animal -> treatment -> lot -> sale with a tick or gap per link.
- No apiary block card: the honey block is enforced in the harvest and market paths (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`; `src/farmbench/tools/registry/market-channels.ts:963-978`) but the Apiary desk renders only hive needs, and `clear_honey_residue` has no curated action.
- The tank card is a thermometer, not a status: no big `Sellable / Discard / Blocked / Hold` word with the reason and the next test date; a disease hold appears only as days left (`src/_astro/src/components/game/dairy-desk.tsx:248-257`).
- Gate coverage is uneven: dairy, animals, florist and the grain wizard share `SaleGateBanner`, but honey, meat and general market outlets show no gate badge with the same vocabulary.
- The fine is invisible as a concept: it posts to the fines account and records a violation with no card explaining why, the amount or how to avoid it (`src/farmbench/tools/registry/food-safety-residue-lab.ts:304-360`).
- No earliest-legal-sale line before treating; withdrawal clocks appear after the action, not as a treatment preview.
- No duplicate-test reassurance in the form: the no-double-charge behaviour is only discovered (`src/farmbench/tools/registry/food-safety-residue-lab.ts:244-263`).
- `get_residue_status` (`src/farmbench/tools/registry/quotes.ts:815-868`) is a read-only tool with no curated entry, so a lot's test state and lineage cannot be inspected from a button.
- `RESIDUE_HOLD_ACTIVE` and `RESIDUE_REJECTED` have copy (`src/_astro/src/game/language.ts:352-353`), but the fine, disposal and apiary-block outcomes have no specific player copy.
- The AI trace lists `run_residue_test` as a tool name with no gate or clock behind the decision.
- (new) The shared `SaleGateBanner` carries no residue-test requirement, no fine and no clearance date - only a status word, a label and an optional day clock (`src/_astro/src/components/game/sale-gate-banner.tsx:16-38,66-110`) - so even the outlets that have a gate cannot say "test required" or "tested day 12".
- (new) The dairy milk hold is published only as `daysRemaining`, with the fallback text "days left not published" (`src/_astro/src/components/game/dairy-desk.tsx:248-257`), so the prompt's hours-level discard timer has no data source on the surface even though ticks exist in the engine.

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
- Project `get_residue_status` (`src/farmbench/tools/registry/quotes.ts:815-868`) into `TurnContext` instead of recomputing in the browser.
- Extend the shared `SaleGateView` to honey, meat and market outlets from `sharedOutletLotBlock` (`src/farmbench/engine/food-safety.ts:980-1002`) so every outlet speaks one vocabulary.
- Carry the earliest legal sale date and the discard-until date from `lotWithdrawalProbe` (`src/farmbench/engine/food-safety.ts:188-213`) into the treatment preview.
- Map `WITHDRAWAL_ACTIVE`, `MILK_HOLD`, `TRACEABILITY_INCOMPLETE`, `HONEY_WITHDRAWAL_ACTIVE` and `LOT_REFUSED` to specific copy with the next action (`src/_astro/src/game/language.ts:352-353,642`).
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

- Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned (`src/farmbench/engine/food-safety.ts:45-1049`); the UX presents their state and gates.
- The full veterinary treatment model is the vet's surface; this prompt only reads its records.
- Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change.
