# Contagion, biosecurity and quarantine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page puts one ordered sale gate above the tabs and on the Sell tab, the milk gate covers standstill, quarantine, withdrawal, milk hold and cold chain, and the herd health tab names treatment products with days left. But there is still no outlet matrix, no control-zone, clinical-sickness, dead-stock or immature-batch row even though the engine publishes those codes, no movement log card, no computed earliest legal sale date, and raw tool names still leak onto the herd surface.

## Since the last report

- **Partly fixed** - the herd health tab still reads the engine's typed `withdrawalClocks` projection and shows each product with days left (`src/_astro/src/game/herd-plan.ts:1705-1727`; `src/_astro/src/components/game/animals-desk.tsx:963-976`). The earliest legal sale date is still not computed anywhere, and the clock has no end day even though the copper panel prints `until Day N` when the engine publishes it (`animals-desk.tsx:914-920`).
- **Remains** - the herd standstill projection still carries only `daysRemaining` and `quarantined` (`src/_elysia/app/src/protocol.ts:3877-3880`), so control zone, certificate state and premises radius still cannot be shown even though the engine persists `controlZoneMiles` (`src/farmbench/engine/livestock-reportable.ts:104,233-262`).
- **Remains** - the herd gate still emits six rows: standstill, quarantine, withdrawal, certificate (not published), traceability (not published), buyer test (not published) (`src/_astro/src/game/herd-plan.ts:861-913`). The engine publishes thirteen codes (`src/farmbench/engine/livestock-sale-gate.ts:74-88`).
- **Remains** - raw tool syntax still reaches the player: `Next step: manage_livestock action:standstill_status` (`src/_astro/src/components/game/sale-gate-banner.tsx:116-119`; remedies set at `src/_astro/src/game/herd-plan.ts:869,878`), the care chip prints `enablingTool` verbatim (`src/_astro/src/components/game/animals-desk.tsx:2273-2277`), and the copper gate code is printed raw (`animals-desk.tsx:935-937`).
- **Remains** - the dairy desk still shows "Last milk test" and "Milk hold" as separate rows (`src/_astro/src/components/game/dairy-desk.tsx:238-257`), but neither says that a negative test does not clear the hold.
- **Remains** - the honey-lot hold countdown is projected (`src/farmbench/engine/observe.ts:1720-1727`; parsed at `src/_astro/src/game/apiary-plan.ts:219-235`) and only appears as a need badge "Treatment withdrawal · N days left" (`apiary-plan.ts:367-380`); the hive card has no hold or bottling row (`src/_astro/src/components/game/apiary-desk.tsx:200-260`).
- **Remains** - dead-stock disposal rows exist in the sales slice with `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` and an enabling tool (`src/farmbench/engine/observe-views.ts:1589-1620`), but the dashboard only renders them through a generic EngineSlice titled "Disposal" in the Market desk (`src/_astro/src/components/game/market-desk.tsx:1339-1343`) - no deadline card, duty or disposal action.
- **Newly found** - the milk gate's withdrawal row is `blocked` with a detail but no `daysRemaining` and no remedy (`src/_astro/src/game/dairy-plan.ts:424-433`), while the herd gate's withdrawal row carries days and the milk-hold row carries a remedy that is a read tool, `get_dairy_status` (`:442-456`).
- **Newly found** - the livestock gate and the milk gate disagree about which checks exist for the same herd: the milk gate has milk-hold and cold-chain rows (`src/_astro/src/game/dairy-plan.ts:434-514`) but no certificate or traceability row; the herd gate has certificate and traceability but no milk-hold or cold-chain (`src/_astro/src/game/herd-plan.ts:892-913`).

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
| Barrier on herd header | partial | partial | no | Gate banner `src/_astro/src/components/game/animals-desk.tsx:1998-2002,2118-2122`; header lines `src/_astro/src/game/herd-plan.ts:1947-1953`; standstill only `src/_elysia/app/src/protocol.ts:3877-3880` |
| Control zone | no | no | no | Engine `src/farmbench/engine/livestock-reportable.ts:233-262`; projection drops it `src/_elysia/app/src/protocol.ts:3877-3880` |
| One gate at every outlet | partial | partial | no | Herd gate `src/_astro/src/game/herd-plan.ts:855-918`; milk gate `src/_astro/src/game/dairy-plan.ts:402-520`; no outlet matrix |
| Withdrawal with clock | partial | partial | no | Product clocks `src/_astro/src/components/game/animals-desk.tsx:963-976`; dairy rows `src/_astro/src/components/game/dairy-desk.tsx:238-257`; typed data `src/_elysia/app/src/protocol.ts:3866-3874` |
| Test result separate from hold | partial | partial | no | Separate rows only `src/_astro/src/components/game/dairy-desk.tsx:238-257`; no "does not clear" note |
| Movement log and evasion fine | no | partial | no | Read tool exists `src/farmbench/tools/registry/foundation.ts:173`; engine `src/farmbench/engine/livestock-movements.ts:31-56`; no UI card |
| Dead stock deadline/duty | partial | partial | no | Generic slice `src/_astro/src/components/game/market-desk.tsx:1339-1343` over `src/farmbench/engine/observe-views.ts:1589-1620`; no card |
| Honey hold / bottling | partial | partial | no | Need badge `src/_astro/src/game/apiary-plan.ts:367-380`; hive rows `src/_astro/src/components/game/apiary-desk.tsx:98-197`; no bottling state |
| Year carry of episode/hold | partial | no | no | Generic carryover `src/_astro/src/components/game/finance-desk.tsx:1467-1572`; no herd note |
| Vet dialog pre-commit disclosure | partial | partial | no | Generic form `src/_astro/src/components/game/action-dialog.tsx:470-505`; treat hint `src/_astro/src/game/action-fields.ts:1184-1187`; no end date |
| In-dialog receipt | partial | partial | no | `src/_astro/src/components/game/action-dialog.tsx:1043-1132`; no gate codes |
| Teaching empty state | partial | n/a | n/a | Section-level "No ... values reported" `src/_astro/src/components/game/animals-desk.tsx:407-426` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The herd standstill projection is only `{ daysRemaining, quarantined }` (`src/_elysia/app/src/protocol.ts:3877-3880`), so the header cannot show a control zone, certificate state, premises radius or infection pressure; the engine has `controlZoneMiles` (`src/farmbench/engine/livestock-reportable.ts:104,233-262`) and the sale gate even computes distance-to-premises refusals (`src/farmbench/engine/livestock-sale-gate.ts:604-643`).
- The herd gate emits six rows (`src/_astro/src/game/herd-plan.ts:861-913`) while the engine's code union includes `CLINICAL_SICK`, `CONTROL_ZONE_BLOCK`, `COHORT_MIXED_WITHDRAWAL`, `DEADSTOCK_NOT_SALEABLE` and `IMMATURE_BATCH` (`src/farmbench/engine/livestock-sale-gate.ts:74-88`). `src/_astro/src/game/language.ts:32-84` already has plain words for several of them, but the gate never produces those rows.
- No outlet matrix: auction, processor, direct buyer, honey, donation and collateral are never listed side by side. The herd page shows one banner (`src/_astro/src/components/game/animals-desk.tsx:1998-2002`), the dairy page another (`src/_astro/src/components/game/dairy-desk.tsx:148-153`), and the grain/flower wizards their own (`src/_astro/src/components/game/grain-sale-wizard.tsx:165-169`; `src/_astro/src/components/game/florist-bench.tsx:304`). Donation and collateral paths show no gate at all.
- Remedy strings are raw tool syntax (`src/_astro/src/game/herd-plan.ts:869,878`; `src/_astro/src/game/dairy-plan.ts:412,421,455`) and `src/_astro/src/components/game/sale-gate-banner.tsx:116-119` prints "Next step: manage_livestock action:standstill_status" when no matching action is available.
- The copper gate code is printed raw beside "Sale blocked" (`src/_astro/src/components/game/animals-desk.tsx:935-937`) instead of a plain sentence.
- Withdrawal clocks show days or ticks left (`src/_astro/src/game/herd-plan.ts:1705-1727`) but never the earliest legal sale date, and the vet form does not compute the withdrawal end before confirm (`src/_astro/src/components/game/action-dialog.tsx:470-505`; the treat hint at `src/_astro/src/game/action-fields.ts:1184-1187` only warns that a withdrawal starts).
- Test versus hold is only two adjacent rows in the dairy facts list (`src/_astro/src/components/game/dairy-desk.tsx:238-257`); there is no test-result card and no "this test does not clear the hold" sentence.
- No movement log card exists. `get_livestock_movements` is a manual read tool (`src/farmbench/tools/registry/foundation.ts:173`), the engine keeps a capped movement ledger with certificates and an evasion marker (`src/farmbench/engine/livestock-movements.ts:31-56`), and the only Guided surface is an alert that tells the player to call the tool (`src/farmbench/engine/observe-alerts.ts:3226-3233`).
- Dead stock has a deadline and disposed flag in the sales slice (`src/farmbench/engine/observe-views.ts:1589-1620`) but no dedicated card, no duty amount, no inspection outcome and no disposal action in the UI; it is a generic engine slice in the Market desk (`src/_astro/src/components/game/market-desk.tsx:1339-1343`).
- The honey card shows hive facts (`src/_astro/src/components/game/apiary-desk.tsx:98-197`) but no per-lot hold, treatment withdrawal or bottling state; the hold is only a need badge (`src/_astro/src/game/apiary-plan.ts:367-380`).
- Quarantine and withdrawal have no year-boundary note on the herd header; carryover is only the finance panel (`src/_astro/src/components/game/finance-desk.tsx:1467-1572`; flattened at `src/_astro/src/game/carryover-plan.ts:168-187`).
- The animal care empty states are per-section (`src/_astro/src/components/game/animals-desk.tsx:407-426`), not the prompt's "No health events. A purchase, a movement or a contact starts the first episode."
- The vet receipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`) repeats the tool receipt and outcome banner but no gate codes, blocked outlets or fine line.
- Disabled action reasons stay in `title` attributes (`src/_astro/src/components/game/animals-desk.tsx:2327`; `src/_astro/src/components/game/dairy-desk.tsx:292`; `src/_astro/src/components/game/sale-gate-banner.tsx:120-127`), invisible on touch and to many screen readers.

## Proposed UX

- **Herd header barrier strip:** chips for Quarantine (day started), Standstill N d, Control zone N mi, Withdrawal N d · sale day M, Infection pressure high - each icon plus words, each scrolling to its card. Needs the projection fields first.
- **Sale gate matrix:** one row per outlet (Auction, Processor, Direct buyer, Honey, Donation, Collateral) with the same code words and days, a Blocked/Check/Clear/Not checked badge, and the enabling action per row. The footer keeps "Checks run in engine order" (`src/_astro/src/components/game/sale-gate-banner.tsx:134-138`).
- **Withdrawal card:** product, course, remaining days, milk hold, earliest legal sale date and the outlets it blocks; reuse `TreatmentClockList` (`src/_astro/src/components/game/animals-desk.tsx:963-976`) and add the computed date.
- **Test result card:** result, day, lab fee and "does not clear the hold" when a hold remains, with hold days beside it.
- **Vet dialog:** product picker from the vet list, bounded course, animal or pen picker, computed withdrawal end day and blocked outlets, test fee, then a receipt with course, end day, gate codes and the fine line, plus "Do another".
- **Movement log:** each movement with certificate state, the standstill it started and any evasion fine; an unreported move shows the fine once and "the standstill still applies".
- **Dead-stock card:** carcass count, hours to deadline, disposal options, duty and inspection outcome, using the existing disposal rows (`src/farmbench/engine/observe-views.ts:1589-1620`).
- **Honey card:** grade, moisture, hold, treatment withdrawal and bottling state, fed by the hold countdown (`src/farmbench/engine/observe.ts:1720-1727`).
- **Quarantine on the map:** the affected pen outlined on the farm board with a Quarantine chip, so the barrier is spatial as well as textual.
- **Year boundary:** a carryover note on the header for episodes, quarantine, withdrawal, hold and residue results.
- **Empty state:** "No health events. A purchase, a movement or a contact starts the first episode."

## Data and server needs

- Publish `controlZoneMiles`, certificate state and premises distance in the herd standstill projection (`src/_elysia/app/src/protocol.ts:3877-3880`; `src/farmbench/engine/livestock-reportable.ts:233-262`; `src/farmbench/engine/livestock-sale-gate.ts:604-643`).
- Publish the full outlet list and each outlet's gate code from `src/farmbench/engine/livestock-sale-gate.ts:471-640`, so the matrix is one engine truth rather than a UI union.
- Publish `earliestLegalSaleDate` and the withdrawal end day on the withdrawal projection; `withdrawalClocks` already carries `withdrawalUntilTick` and `daysRemaining` (`src/_elysia/app/src/protocol.ts:3866-3874`) but no player-facing date.
- Project herd movements with certificate state and evasion fines (`src/farmbench/engine/livestock-movements.ts:31-56,127-200`) or expose them as records; a read tool exists (`src/farmbench/tools/registry/foundation.ts:173`).
- Project dead-stock duty and inspection next to the disposal rows (`src/farmbench/engine/observe-views.ts:1589-1620`; engine duties `src/farmbench/engine/waste-system.ts:361-399`).
- Add residue test results as their own record fields (result, day, fee, clears-hold) rather than free-text inbox lines.
- Carry episode, quarantine, withdrawal, hold and residue result through the year-boundary carryover with source herd ids (`src/_astro/src/game/carryover-plan.ts:168-187`).
- Use the plain-language gate entries that already exist (`src/_astro/src/game/language.ts:32-84`) instead of raw codes.

## Accessibility

- Keyboard: Animals desk -> herd -> tabs (`src/_astro/src/components/game/animals-desk.tsx:2004-2032`) -> health tab -> action -> confirm. The tablist supports Arrow/Home/End (`:1961-1979`), which is a real strength. Escape raises a discard guard in the action dialog when the form is dirty (`src/_astro/src/components/game/action-dialog.tsx:262-272`) but is not handled by the Office dialog (`src/_astro/src/hooks/use-focus-trap.ts:34-57` handles Tab only).
- Quarantine, standstill and withdrawal are icon plus text plus days remaining (`src/_astro/src/components/game/sale-gate-banner.tsx:98-131`); colour is never the only carrier.
- Units: days, ticks, mL, kg, dollars and head appear in text, with tabular numbers on clocks (`src/_astro/src/components/game/animals-desk.tsx:970`).
- Reduced motion: no countdown ring animation exists; a positive test has no flash. Pure text counts are already the default.
- Plain words for residue, withdrawal, standstill and control zone: `src/_astro/src/game/language.ts:32-84` has entries but the gate and copper panel still print raw codes (`src/_astro/src/components/game/animals-desk.tsx:935-937`; `src/_astro/src/components/game/sale-gate-banner.tsx:118`).
- 44 px targets: the shared Button sizes are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-30`), so Test, Treat and Sell do not meet 44 px.
- 360 px: gate rows are `flex-wrap` list items (`src/_astro/src/components/game/sale-gate-banner.tsx:98-101`), which should stack; axe status cannot be verified by reading code and is unchecked this pass.

## Player mental model and learnability

- **Prerequisites:** sick animals can spread disease, medicine needs time to leave the body, and a sale is a gate, not a right.
- **Likely misconception:** "The animal looks healthy, so it can be sold." The correction: the gate reads the persisted withdrawal, hold and episode, not appearance.
- **First success:** a clean test after a scare and a quarantine chip that turns off.
- **Teaching order:** standstill -> isolate -> test -> treat and withdrawal -> milk hold -> sale gate -> movement tracing -> honey -> disposal -> year carryover.
- **Safe practice:** practice mode with a purchased animal, a full clock and no cash at risk.

## Usability risks

- **A treated animal is sold inside withdrawal** - prevention: Sell disabled with the countdown and earliest legal date (the countdown exists at `src/_astro/src/components/game/sale-gate-banner.tsx:72-96`; the date does not); recovery: the refusal stays in the journal.
- **A negative test is read as full clearance** - prevention: test and hold as separate cards with "does not clear the hold" (today only two rows at `src/_astro/src/components/game/dairy-desk.tsx:238-257`); recovery: the hold card names remaining days.
- **A quarantine is assumed to lift at the year boundary** - prevention: the carryover note on the header; recovery: the episode record shows the start year.
- **Trust risk: one outlet refuses while another accepts** - prevention: the matrix shows every outlet from one code set; recovery: any acceptance is reported as a bug through the record id. Today the herd and milk gates do not even agree on which rows exist.
- **A hold with no published end date reads as clear** - prevention: "end date not published" in words (`src/_astro/src/components/game/dairy-desk.tsx:253-255` already does this for the milk hold); recovery: the vet card names the product and course that set it.
- **Disabled outlet with an invisible reason** - the gate action button and the desk buttons carry reasons in `title` only (`src/_astro/src/components/game/sale-gate-banner.tsx:120-127`; `src/_astro/src/components/game/animals-desk.tsx:2327`; `src/_astro/src/components/game/dairy-desk.tsx:292`); prevention: each outlet row keeps its button with the gate code in plain words beside it; recovery: the row names the enabling action or the wait.
- **The herd card overflows on a phone** - prevention: header chips wrap and the gate matrix stacks (`src/_astro/src/components/game/sale-gate-banner.tsx:98`); recovery: the withdrawal card is reachable from the header without sideways scroll.

## Emotional experience and pacing

- **Before:** vigilance - a herd you are responsible for.
- **During:** tension around the test, the countdown and a buyer's offer.
- **After:** relief at a clean result; sober resolve when culling is right.
- **Peak and ending:** the peak is the clean test after an outbreak; the ending is the quarantine lifted with the history still readable. The current gate shows the countdown but not the release date, so the peak has no landing point.

## Juice and feedback moments

- **Quarantine tape** (level 2): the chip drops over the pen card with the day it started; reduced motion: static chip; sound: one low, serious note, opt-in.
- **Clean test** (level 3): the result card settles on negative and the hold card shows what remains; reduced motion: final result; sound: a soft exhale, opt-in.
- **Residue fail** (level 2): the card turns amber with the fine and blocked outlets; reduced motion: static card; sound: one dull note, opt-in.
- **Standstill countdown** (level 1): the day count ticks down once per day; reduced motion: static number; sound: none.

## Open questions

- How much of the disease chain should be visible versus discovered through the vet?
- Should the player see individual animals or only the herd aggregate by default?
- Is quarantine best taught as a drawn boundary on the farm map or as a list of blocked outlets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - Raw tool names render (`src/_astro/src/components/game/sale-gate-banner.tsx:118`; `src/_astro/src/components/game/animals-desk.tsx:2273-2277`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - Action dialog has a preview and an irreversible acknowledgement (`src/_astro/src/components/game/action-dialog.tsx:470-544`).
- [ ] The result is visible in the journal/inbox and inspectable. - Journal and receipt exist (`src/_astro/src/components/game/journal-panel.tsx:130-176`; `src/_astro/src/components/game/action-dialog.tsx:1043-1132`).
- [ ] Every outlet shows the same gate code for the same animal or lot. - No outlet matrix exists; one banner per family (`src/_astro/src/components/game/animals-desk.tsx:1998-2002`).
- [ ] Withdrawal and hold countdowns are visible before the sale attempt. - Countdowns render on the Sell tab and dairy card (`src/_astro/src/components/game/sale-gate-banner.tsx:72-96`; `src/_astro/src/components/game/dairy-desk.tsx:238-257`).
- [ ] A test result and a hold are shown as separate states. - Rows are separate (`src/_astro/src/components/game/dairy-desk.tsx:238-257`) but there is no explanatory card.
- [ ] An unreported movement posts its fine once and still cannot bypass the standstill. - Engine does it; no Guided card shows it (`src/farmbench/engine/livestock-movements.ts:31-56`; `src/farmbench/engine/observe-alerts.ts:3226-3233`).
- [ ] Quarantine, withdrawal and holds survive herd replacement and the year boundary. - No herd carryover note; only the finance panel (`src/_astro/src/components/game/finance-desk.tsx:1467-1572`).
- [ ] Dead stock has a visible deadline, duty and disposal action. - Only a generic slice (`src/_astro/src/components/game/market-desk.tsx:1339-1343`).
- [ ] No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a title. - Raw tool and code strings render (`src/_astro/src/components/game/animals-desk.tsx:935-937,2273-2277`).
- [ ] Treatment is a named product plus a bounded course, with the withdrawal end day computed, unit-labelled and shown before confirm. - Product is named after the fact (`src/_astro/src/components/game/animals-desk.tsx:963-976`); no end date in the form.
- [ ] The vet and sale dialogs end in an in-dialog receipt with the gate codes and the fine line. - Receipt has no gate codes (`src/_astro/src/components/game/action-dialog.tsx:1082-1109`).
- [ ] A disabled outlet button states its gate code in plain words; a test names that the same code is shown at every outlet. - Disabled reasons are `title` attributes (`src/_astro/src/components/game/animals-desk.tsx:2327`).
- [ ] At 360 px the gate matrix stacks with no horizontal overflow; axe reports no serious or critical violations with the vet dialog open. - Rows wrap; axe and 44 px targets unverified this pass, shared buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-30`).

## Core dependencies (out of scope)

- Pathogens, control radii, test accuracy, treatment courses and withdrawal lengths are engine calibration; the UI displays them.
- Buyer gate codes, grades and processor capacity are engine and catalog truth.
- Waste duty, fine caps and inspection outcomes are engine rules; the card shows the posted amounts.
- The herd aggregate versus individual animal model is engine detail; the UI follows the configured level.
