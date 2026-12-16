# Contagion, biosecurity and quarantine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd and milk sale gates already name standstill, quarantine and withdrawal with days remaining, and the herd page shows disease, withdrawal clocks, tank temperature and vaccine cold chain, but there is no outlet matrix, no control-zone or test-result card, no movement log, dead-stock card or honey hold, and the vet dialog does not compute the earliest legal sale date before confirm.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/04-contagion-biosecurity-and-quarantine.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every outlet shows the same gate code for the same animal or lot | gap holds | gap: no per-outlet gate matrix shows the same code at auction, processor, direct, honey, donation and collateral - the herd gate emits six rows and never control zone, residue, dead stock or outlet rows [assertion: Error: expect(locator).toBeVisible() failed] |
| Withdrawal and hold countdowns are visible before the sale attempt | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/treatment/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--085f7-le-before-the-sale-attempt-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--085f7-le-before-the-sale-attempt-/error-context.md) |
| A test result and a hold are shown as separate states | gap holds | gap: no test-result card is separated from the hold; the desk never says that a negative test does not clear the hold [assertion: Error: expect(locator).toBeVisible() failed] |
| An unreported movement posts its fine once and still cannot bypass the standstill | gap holds | gap: no movement log states the evasion fine or that the standstill still applies - movements are engine state with no UI card; the fine itself posts once and its unpaid remainder is now a real payable [assertion: Error: expect(locator).toBeVisible() failed] |
| Quarantine, withdrawal and holds survive herd replacement and the year boundary | gap holds | gap: nothing on the herd header shows a quarantine, withdrawal or hold carried across a year or a herd replacement; carryover is only a finance-desk panel - gate 5 confirms the episode, quarantine, hold and residue fields are absolute or persisted [assertion: Error: expect(locator).toBeVisible() failed] |
| Dead stock has a visible deadline, duty and disposal action | gap holds | gap: no dead-stock card shows a deadline, a duty and a disposal action - dead stock is only a line inside manure waste duties [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a… | UNEXPECTED FAIL | Error: the tool name "husbandry_task" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "husbandry_task" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing Water & E… (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--86398-outlet-ids-stay-in-a-title-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--86398-outlet-ids-stay-in-a-title-/error-context.md) |
| Treatment is a named product plus a bounded course, with the withdrawal end day… | gap holds | gap: the desk shows a withdrawal but never the product, the course, or a computed earliest legal sale date before confirm [assertion: Error: expect(locator).toBeVisible() failed] |
| The vet and sale dialogs end in an in-dialog receipt with the gate codes and the fine… | gap holds | gap: no vet or sale receipt repeats the gate codes or a fine line in the dialog [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled outlet button states its gate code in plain words; a test names that the… | gap holds | gap: only one gate sentence is shown; no outlet list repeats the same code for the same animal [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the gate matrix stacks with no horizontal overflow; axe reports no serious or… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--8e029-s-with-the-vet-dialog-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--8e029-s-with-the-vet-dialog-open-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Withdrawal and hold countdowns are visible before the sale attempt` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/treatment/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a…` fails before its gap marker: Error: the tool name "husbandry_task" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "husbandry_task" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing Water & E….
- **New truth** - `At 360 px the gate matrix stacks with no horizontal overflow; axe reports no serious or…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe reports `color-contrast` violations on the 360 px gate matrix.
- The herd surface leaks the raw tool name `husbandry_task`.
- No `treatment` text is visible before the sale attempt.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The barrier always visible on the herd header: infection pressure, quarantine, standstill, control zone and withdrawal.
- One truth at every outlet: auction, processor, direct buyer, honey buyer, donation and collateral all read the same gate.
- Treatment with a clock: a course starts the withdrawal, and the sale stays blocked until the clock really expires.
- Test versus hold: a test result is shown separately from a hold, so a negative test never implies clearance.
- Movement tracing: every animal movement has a record; an unreported move posts its fine and still cannot bypass the standstill.
- Disposal as biosecurity: dead stock has a deadline, a duty and an inspection; a condemned animal never regains premium.
- Year survival: episode, quarantine, withdrawal, hold and residue result carry over.
- A herd health header, withdrawal card, test result card, sale gate matrix, movement log, honey card, dead-stock card and a teaching empty state.
- A vet dialog that takes a named product and bounded course, computes and shows the withdrawal end day, the outlets it blocks and the test fee before confirm, and ends in a receipt.
- Plain gate words (Standstill, Control zone, Quarantine, Withdrawal, Traceability incomplete, Dead stock not saleable, Certificate required), never a weaker outlet.
- Icon-plus-text plus days remaining, units, reduced motion, first-use tooltips, and a 360 px stacked gate matrix with 44 px Test, Treat and Sell.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barrier on herd header | partial | partial | no | `animals-desk.tsx:1890-1894,2149-2153`; standstill only `herd-plan.ts:853-916` |
| Control zone | no | no | no | engine has it `livestock-reportable.ts:103,237-250`; projection drops it `protocol.ts:3368-3371` |
| One gate at every outlet | partial | partial | no | herd gate `herd-plan.ts:853-916`; milk gate `dairy-plan.ts:394-470`; no outlet matrix |
| Withdrawal with clock | partial | partial | no | `animals-desk.tsx:862-875,1968-1979`; `dairy-desk.tsx:64-79,240-275` |
| Test result separate from hold | partial | partial | no | milk hold row only `dairy-plan.ts:432-445`; no test card |
| Movement log and evasion fine | no | no | no | engine `livestock-movements.ts:37-190,413-517`; no UI card |
| Dead stock deadline/duty | partial | partial | no | waste duties `manure-desk.tsx:891-1017`; no dead-stock card; engine `livestock-husbandry.ts:42-44,1581-1586` |
| Honey hold / bottling | partial | partial | no | honey kg only `apiary-desk.tsx:108,245,867-882`; `HONEY_WITHDRAWAL_ACTIVE` `language.ts:32` |
| Year carry of episode/hold | partial | partial | no | generic carryover `finance-desk.tsx:1332-1437`; no herd carryover note |
| Vet dialog pre-commit disclosure | partial | partial | no | generic form `action-dialog.tsx:542-730`; no earliest legal date |
| In-dialog receipt | partial | partial | no | `action-dialog.tsx:883-981`; `outcome-banner.tsx:468-617` |
| Empty state | partial | n/a | n/a | section-level "No ... values reported" `animals-desk.tsx:1843-1852` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The herd `standstill` projection carries only `daysRemaining` and `quarantined` (`protocol.ts:3368-3371`), so control zone, certificate and premises radius cannot be shown even though the engine persists `controlZoneMiles` (`livestock-reportable.ts:103,237-266`).
- `saleGate` emits six rows - standstill, quarantine, withdrawal, certificate, traceability, buyer test (`herd-plan.ts:853-916`) - but no control zone, residue test, dead stock or outlet rows; the type already lists `phi`, `milk-hold`, `cooler`, `grade`, `price` and others (`herd-plan.ts:805-821`) that no herd gate produces.
- There is no outlet matrix: auction, processor, direct buyer, honey buyer, donation and collateral are not listed side by side, and donation or collateral paths never show the gate.
- The remedy string is raw tool syntax - `manage_livestock action:standstill_status` (`herd-plan.ts:867,876`; `dairy-plan.ts:407,417`) - and `sale-gate-banner.tsx:76-87` prints "Next step: manage_livestock action:standstill_status" verbatim when no matching action is available.
- The copper sale gate code is printed raw (`animals-desk.tsx:829-845`), not in plain words.
- Withdrawal clocks show days left but never the earliest legal sale date, and the vet form does not compute the withdrawal end before confirm (`action-dialog.tsx:542-730`).
- There is no test result card: a lab or residue result lands in the journal/inbox as a tool result, separate from the hold only by luck of wording.
- No movement log card exists; movements are engine state (`livestock-movements.ts:413-517`) and only appear, if at all, as linked records in the herd history.
- No dead-stock card with carcass count, hours to deadline, disposal options and duty; dead-stock work is only a line inside the manure waste duties (`manure-desk.tsx:891-900`).
- The honey card shows kilograms but no hold, treatment withdrawal or bottling state (`apiary-desk.tsx:108,245,867-882`).
- Quarantine and withdrawal have no year-boundary note on the herd header; carryover is only a finance-desk panel (`finance-desk.tsx:1332-1437`).
- The animal care empty state is per-section, not the prompt's "No health events..." teaching state (`animals-desk.tsx:1843-1852`).

## Proposed UX

- **Herd header barrier strip:** chips for `Quarantine` (day started), `Standstill 12 d`, `Control zone 10 mi`, `Withdrawal 5 d · sale day 219`, `Infection pressure high`, each icon plus words; clicking one scrolls to its card.
- **Sale gate matrix:** one row per outlet (Auction, Processor, Direct buyer, Honey, Donation, Collateral) with the same code words and days, a `Blocked / Check / Clear / Not checked` badge, and the enabling action per row. The footer keeps "Checks run in engine order".
- **Withdrawal card:** product, course, remaining days, milk hold, earliest legal sale date, and the outlets it blocks.
- **Test result card:** result, day, lab fee, and "does not clear the hold" when a hold remains, with the hold days beside it.
- **Vet dialog:** product picker from the vet list, bounded course, animal or pen picker, a computed withdrawal end day and blocked outlets, the test fee, then a receipt with course, end day, gate codes and the fine line, plus "Do another".
- **Movement log:** each movement with certificate state, the standstill it started, and any evasion fine; an unreported move shows the fine once and "the standstill still applies".
- **Dead-stock card:** carcass count, hours to deadline, disposal options, duty and the inspection outcome.
- **Honey card:** grade, moisture, hold, treatment withdrawal and bottling state.
- **Quarantine on the map:** the affected pen outlined on the farm board with a `Quarantine` chip, so the barrier is spatial as well as textual.
- **Year boundary:** a carryover note on the header for episodes, quarantine, withdrawal, hold and residue results.
- **Empty state:** "No health events. A purchase, a movement or a contact starts the first episode."

## Data and server needs

- Publish `controlZoneMiles`, certificate state and premises distance in the herd standstill projection (`protocol.ts:3368-3371`; `livestock-reportable.ts:237-266`; `livestock-sale-gate.ts:599-647`).
- Publish the full outlet list and each outlet's gate code from `livestock-sale-gate.ts`, so the matrix is one engine truth and not a UI union.
- Publish `earliestLegalSaleDate` and the withdrawal end day on the withdrawal projection (`protocol.ts:3354-3364` already has `withdrawalUntilTick` and `ticksRemaining`; the day is not derived for the player).
- Project herd movements with certificate state and evasion fines (`livestock-movements.ts:413-517`), or expose them as records.
- Project dead-stock deadlines and duty (`livestock-husbandry.ts:1581-1586`) and the honey hold from the hive/lot state.
- Add residue test results as their own record fields (result, day, fee, clears-hold) rather than free-text inbox lines.
- Carry episode, quarantine, withdrawal, hold and residue result through the year-boundary carryover with their source herd ids (`carryover-plan.ts`).
- Add plain-language entries for the gate codes (`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED`, `MILK_HOLD`, `TRACEABILITY_INCOMPLETE` already exist in `language.ts:61-72`; the UI must use them instead of raw codes).

## Accessibility

- Keyboard: Animals desk -> herd -> health tab -> action -> confirm, fully tabbable, Escape closes the vet dialog with a discard guard and returns focus to the herd header.
- Quarantine, standstill and withdrawal are icon plus text plus days remaining; colour is never the carrier.
- Units: days, mL, kg, dollars, head, with tabular counts.
- Reduced motion converts countdown rings to plain day counts; no flashing on a positive test.
- Plain words for residue, withdrawal, standstill and control zone with first-use tooltips.
- At 360 px the gate matrix stacks one row per outlet with the same code text and no horizontal overflow; Test, Treat and Sell are 44 px; the vet dialog is axe-clean.

## Player mental model and learnability

- **Prerequisites:** sick animals can spread disease, medicine needs time to leave the body, and a sale is a gate, not a right.
- **Likely misconception:** "The animal looks healthy, so it can be sold." The correction: the gate reads the persisted withdrawal, hold and episode, not appearance.
- **First success:** a clean test after a scare and a quarantine chip that turns off.
- **Teaching order:** standstill -> isolate -> test -> treat and withdrawal -> milk hold -> sale gate -> movement tracing -> honey -> disposal -> year carryover.
- **Safe practice:** practice mode with a purchased animal, a full clock and no cash at risk.

## Usability risks

- **A treated animal is sold inside withdrawal** - prevention: Sell disabled with the countdown and earliest legal date; recovery: the refusal stays in the journal.
- **A negative test is read as full clearance** - prevention: test and hold are separate cards; recovery: the hold card names the remaining days.
- **A quarantine is assumed to lift at the year boundary** - prevention: the carryover note on the header; recovery: the episode record shows the start year.
- **Trust risk: one outlet refuses while another accepts** - prevention: the matrix shows every outlet from one code set; recovery: any acceptance is reported as a bug through the record id.
- **A hold with no published end date reads as clear** - prevention: "end date not published" in words; recovery: the vet card names the product and course that set it.
- **Sell is disabled with an invisible reason** - prevention: each row keeps its button with the gate code in plain words; recovery: it names the enabling action or the wait.

## Emotional experience and pacing

- **Before:** vigilance - a herd you are responsible for.
- **During:** tension around the test, the countdown and a buyer's offer.
- **After:** relief at a clean result; sober resolve when culling is right.
- **Peak and ending:** the peak is the clean test after an outbreak; the ending is the quarantine lifted with the history still readable. Remove shame - the UI teaches, it does not accuse.

## Juice and feedback moments

- **Quarantine tape** (level 2): the chip drops over the pen card with the day it started; reduced motion: static chip; sound: one low, serious note, opt-in.
- **Clean test** (level 3): the result card settles on negative and the hold card shows what remains; reduced motion: final result; sound: a soft exhale, opt-in.
- **Residue fail** (level 2): the card turns amber with the fine and blocked outlets; reduced motion: static card; sound: one dull note, opt-in.
- **Standstill countdown** (level 1): the day count ticks once per day; reduced motion: static number; sound: none.

## Open questions

- How much of the disease chain should be visible versus discovered through the vet?
- Should the player see individual animals or only the herd aggregate by default?
- Is quarantine best taught as a drawn boundary on the farm map or as a list of blocked outlets?
- Does the outlet matrix reduce anxiety or increase it by showing every refusal at once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every outlet shows the same gate code for the same animal or lot.
- [ ] Withdrawal and hold countdowns are visible before the sale attempt.
- [ ] A test result and a hold are shown as separate states.
- [ ] An unreported movement posts its fine once and still cannot bypass the standstill.
- [ ] Quarantine, withdrawal and holds survive herd replacement and the year boundary.
- [ ] Dead stock has a visible deadline, duty and disposal action.
- [ ] No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a title.
- [ ] Treatment is a named product plus a bounded course, with the withdrawal end day computed, unit-labelled and shown before confirm.
- [ ] The vet and sale dialogs end in an in-dialog receipt with gate codes and the fine line.
- [ ] A disabled outlet button states its gate code in plain words; a test names that the same code is shown at every outlet.
- [ ] At 360 px the gate matrix stacks with no horizontal overflow; axe is clean with the vet dialog open.

## Core dependencies (out of scope)

- Pathogens, control radii, test accuracy, treatment courses and withdrawal lengths are engine calibration; the UI displays them.
- Buyer gate codes, grades and processor capacity are engine and catalog truth.
- Waste duty, fine caps and inspection outcomes are engine rules; the card shows the posted amounts.
- The herd aggregate versus individual animal model is engine detail; the UI follows the configured level.
