# Contagion, biosecurity and quarantine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk shows withdrawal clocks and a sale-block banner, and the Dairy desk shows tank temperature and milk holds, but there is no quarantine chip on the herd header, no outlet gate matrix, no separate test-versus-hold card, no movement log, no honey card and no dead-stock card, so the invisible barrier the prompt wants the player to feel is mostly invisible to the player.

## What the prompt asks for

- See the barrier: infection pressure, quarantine, standstill, control zone and withdrawal on the herd header at all times.
- One truth at every outlet: auction, processor, direct buyer, honey buyer, donation and collateral all read the same gate.
- Treatment with a clock: a course starts withdrawal, and the sale stays blocked until the clock really expires.
- Test versus hold: a test result is shown separately from a hold, so a negative test never implies clearance by itself.
- Trace the movement: every animal movement has a record; an unreported move posts its fine and still cannot bypass the standstill.
- Disposal is part of biosecurity: dead stock has a deadline, a duty and an inspection, and a condemned animal never regains premium.
- Survive the year: episode, quarantine, withdrawal, hold and residue result carry over.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header barrier: infection, quarantine, standstill, control zone, withdrawal | partial | partial | no | Header shows id and species only `animals-desk.tsx:634-650`; withdrawal clocks live in the Health tab `711-720`; sale-block banner `299-313` |
| Quarantine chip and countdown | no | no | no | `quarantine_herd` tool `tools/livestock/livestock.ts:155-163`; Guided action `action-catalog.ts:264-270`; no card renders the persisted quarantine day |
| One gate code set at every outlet | partial | partial | no | Shared engine gate `food-safety.ts:545-568`; refusal after submit `outcome-banner.tsx:20-38,179-238`; no outlet matrix |
| Sale actions disabled while blocked | partial | partial | no | `saleBlock` filters sale actions `animals-desk.tsx:195-200`; `saleBlock` reads withdrawal only `herd-plan.ts:622-661` |
| Treatment with withdrawal and earliest legal sale date | partial | partial | no | Treat actions `action-catalog.ts:238-241,330-340`; withdrawal rows `animals-desk.tsx:711-720`; no earliest legal date |
| Test result separate from hold | no | no | no | Withdrawal-ish field walk only `herd-plan.ts:281-315`; no test card, no hold card |
| Movement log with certificate state and standstill | no | no | no | No movement surface in `_astro`; engine `livestock-movements.ts:29,82-87` |
| Evasion fine posted once and shown | no | no | no | Engine marker `livestock-movements.ts:29,82-87`; nothing renders it |
| Dead-stock card with deadline, duty and disposal | no | no | no | No carcass or dead-stock component; Manure desk shows waste deadlines only `manure-desk.tsx:209,268,420-440` |
| Honey card: grade, moisture, hold, withdrawal, bottling | partial | partial | no | Apiary scalars and contracts appear on the Neighbours desk `neighbours-desk.tsx:285-290,630-660`; no honey lot card |
| Vet dialog preview: cost, withdrawal, blocked outlets | partial | partial | no | Generic action dialog `action-dialog.tsx:130-200`; no outlet or withdrawal preview for treat |
| Milk hold and dump | partial | partial | no | Tank gauge `dairy-desk.tsx:143-162`; dump share `53-58,164-168`; withdrawal text `60-77`; dump action `action-catalog.ts:330-340` |
| Year carryover of episode, quarantine, hold, residue | partial | partial | no | Carryover desk `finance-desk.tsx:259-263,809-908`; season recap `season-recap.tsx`; no biosecurity card |

## Gaps

- The herd header has no barrier strip. Quarantine is persisted on the herd (`livestock-disease.ts:182-184,328`) and started by `quarantine_herd` (`tools/livestock/livestock.ts:155-163`), but the header renders only the id and species badge (`animals-desk.tsx:634-650`) and the Health tab shows withdrawal clocks and alert lines (`711-720`), not quarantine, standstill or control-zone days.
- The sale-block logic reads withdrawal fields only (`herd-plan.ts:622-661`), so a herd in quarantine without a withdrawal keeps its Sell buttons enabled (`animals-desk.tsx:195-200`) and the player learns about the block from a post-submit refusal.
- There is no outlet matrix: the Market desk lists saleable lots and the grain wizard shows an estimated ticket (`market-depth.tsx:52-209`; `grain-sale-wizard.tsx:72-82`), while refusals appear after the fact in `OutcomeBanner`. The player cannot see that auction, processor, direct, honey, donation and collateral read the same code set before choosing.
- `HELD_CODES` (`outcome-banner.tsx:20-28`) covers withdrawal and lien but not quarantine, standstill, traceability-incomplete or dead-stock codes, so those refusals render as plain failures rather than expected guards.
- Test result and hold are not separate states. The UI walks any withdrawal-ish field into one flat clock list (`herd-plan.ts:281-315`), so "test negative, hold continues" cannot be expressed, and a positive result has no dedicated card.
- Movement, certificate state and the evasion fine have no surface at all; the engine persists them (`livestock-movements.ts:29,82-87`) and the player never sees the record.
- Dead stock has no card: the disposal deadline and duty exist in the engine, while the only waste surface is the Manure desk's deadline/alert list (`manure-desk.tsx:209,268,420-440`).
- Honey is shown as generic apiary scalars on the wrong desk (`neighbours-desk.tsx:285-290,630-660`); there is no honey lot card with hold, withdrawal or bottling state, so a held honey sale is a mystery.
- The treatment preview is generic: it does not name the product, withdrawal length, earliest legal sale date or the outlets that will refuse (`action-dialog.tsx:130-200`).
- Quarantine, withdrawal, holds and residue results do carry over in engine state, but the year-boundary UI is a flattened Finance carryover (`carryover-plan.ts:162-213`), not a biosecurity summary that says what stays in force.

## Proposed UX

- **Entry:** Animals desk -> herd -> a persistent barrier header. The header carries chips for `Quarantine`, `Standstill`, `Control zone`, `Withdrawal`, `Residue hold` and `Traceability`, each icon plus word plus days remaining.
- **Quarantine card:** reason and source, start day, days remaining, the outlets it blocks, the actions that help (test, isolate, pay for release where the engine allows), and one line saying what will *not* lift it early.
- **Withdrawal card:** product, course, days remaining, milk hold, and the earliest legal sale date in words and a date.
- **Test card beside the hold card:** the result, its day, the lab fee, and a plain "does not clear the hold" note while the hold remains. The two cards never merge.
- **Sale gate matrix:** on every sale wizard, one row per outlet (auction, processor, direct, honey, donation, collateral) with the same gate code, a plain reason and the enabling action; a refused row is disabled, not hidden.
- **Movement card:** each movement, its certificate state, the standstill it started, and any evasion fine with its day and cap.
- **Dead-stock card:** carcass count, hours to deadline, disposal options and the posted duty.
- **Honey card:** grade, moisture, hold, treatment withdrawal and bottling state beside the honey lot.
- **Primary flow:** notice a quarantine chip -> read the barrier and the blocked outlets -> test -> treat with the withdrawal previewed -> wait out the clock -> re-check -> sell through a gate that now opens.
- **Empty state:** "No health events. A purchase, a movement or a contact starts the first episode."

## Data and server needs

- Type the herd health projection: quarantine state and day, standstill, control zone, withdrawal product and days, earliest legal sale date, hold reason and residue result, each with a source and basis.
- Add an `OutletGateView` per animal or lot: outlet id, gate code, plain reason, discount and enabling tool, generated from one engine code set (`food-safety.ts:545-568`).
- Add a `MovementLogView` with certificate state, standstill started and evasion fine (`livestock-movements.ts:29,82-87`).
- Add a `DeadStockView` with carcasses, deadline, duty and disposal options, and a `HoneyLotView` with grade, moisture, hold and bottling state.
- Extend the outcome banner's held-code set from the engine's guard codes rather than a hand-written list (`outcome-banner.tsx:20-38`).
- Add the treatment preview fields (cost, withdrawal days, blocked outlets) to the action dialog's preview details.
- Keep pathogen spread, test accuracy, withdrawal lengths, buyer gate codes and waste duty engine-owned; the UI displays them.

## Accessibility

- Keyboard path: Animals desk -> herd -> health tab -> action -> confirm, with focus returning to the herd row.
- Quarantine, standstill and withdrawal are icon plus text plus days remaining, never colour alone.
- Units (days, mL, kg, dollars, head) are always shown in `tabular-nums`.
- Reduced motion: countdown rings become plain day counts and a positive test never flashes; existing animations fall back under `prefers-reduced-motion` (`global.css:216-219`).
- Plain words for residue, withdrawal, standstill and control zone with first-use glossary tooltips (`glossary.ts:149-192`).

## Player mental model and learnability

- **Prerequisites:** sick animals can spread disease; medicine needs time to leave the body; a sale is a gate, not a right.
- **Likely misconception:** "The animal looks healthy, so it can be sold." The correction: the gate reads the persisted withdrawal, hold and episode, not the animal's appearance.
- **First success:** a clean test after a scare and a quarantine chip that turns off.
- **Teaching order:** standstill -> isolate -> test -> treat and withdrawal -> milk hold -> sale gate -> movement tracing -> honey -> disposal -> year carryover.
- **Safe practice:** practice mode with a purchased animal, a full clock and no cash at risk.

## Usability risks

- **A treated animal is sold inside withdrawal** - prevention: the Sell action is disabled with the countdown and the earliest legal date; recovery: the journal keeps the refusal.
- **A negative test is read as full clearance** - prevention: test and hold are separate cards with separate states; recovery: the hold card names the remaining days.
- **A quarantined herd still shows Sell** - prevention: the sale block reads quarantine as well as withdrawal; recovery: the refusal names the quarantine day and the enabling action.
- **Trust risk: one outlet refuses while another accepts** - prevention: the gate matrix shows every outlet from one code set; recovery: any acceptance is reported as a bug through the record id.

## Emotional experience and pacing

- **Before:** vigilance - a herd you are responsible for.
- **During:** tension around the test, the countdown and a buyer's offer.
- **After:** relief at a clean result; sober resolve when culling is the right call.
- **Peak and ending:** the peak is the clean test after an outbreak; the ending is the quarantine lifted with the history still readable. Remove shame - the UI teaches, it does not accuse.

## Juice and feedback moments

- **Quarantine tape** (level 2): the chip drops over the pen card with the day it started; reduced motion: static chip; sound: one low, serious note, opt-in.
- **Clean test** (level 3): the result card settles on negative and the hold card shows what remains; reduced motion: final result; sound: a soft exhale, opt-in.
- **Residue fail** (level 2): the card turns amber with the fine and the blocked outlets; reduced motion: static card; sound: one dull note, opt-in.
- **Standstill countdown** (level 1): the day count ticks down once per day; reduced motion: static number; sound: none.

## Open questions

- How much of the disease chain should be visible versus discovered through the vet?
- Should the player see individual animals or only the herd aggregate by default?
- Is a quarantine best taught as a drawn boundary on the farm map or as a list of blocked outlets?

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

## Core dependencies (out of scope)

- Pathogens, control radii, test accuracy, treatment courses and withdrawal lengths are engine calibration; the UI displays them.
- Buyer gate codes, grades and processor capacity are engine and catalog truth.
- Waste duty, fine caps and inspection outcomes are engine rules; the card shows the posted amounts.
- The herd aggregate versus individual animal model is engine detail; the UI follows the configured level.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The herd header has no barrier strip. Quarantine is persisted on the herd (`livestock-disease.ts:182-184,328`) and started by `quarantine_herd` (`tools/livestock/livestock.ts:155-163`), but the header renders only the id and species badge (`animals-desk.tsx:634-650`) and the Health tab shows withdrawal clocks and alert lines (`711-720`), not quarantine, standstill or control-zone days.
  - The sale-block logic reads withdrawal fields only (`herd-plan.ts:622-661`), so a herd in quarantine without a withdrawal keeps its Sell buttons enabled (`animals-desk.tsx:195-200`) and the player learns about the block from a post-submit refusal.
  - There is no outlet matrix: the Market desk lists saleable lots and the grain wizard shows an estimated ticket (`market-depth.tsx:52-209`; `grain-sale-wizard.tsx:72-82`), while refusals appear after the fact in `OutcomeBanner`. The player cannot see that auction, processor, direct, honey, donation and collateral read the same code set before choosing.
  - `HELD_CODES` (`outcome-banner.tsx:20-28`) covers withdrawal and lien but not quarantine, standstill, traceability-incomplete or dead-stock codes, so those refusals render as plain failures rather than expected guards.
  - Test result and hold are not separate states. The UI walks any withdrawal-ish field into one flat clock list (`herd-plan.ts:281-315`), so "test negative, hold continues" cannot be expressed, and a positive result has no dedicated card.
  - Movement, certificate state and the evasion fine have no surface at all; the engine persists them (`livestock-movements.ts:29,82-87`) and the player never sees the record.
  - Dead stock has no card: the disposal deadline and duty exist in the engine, while the only waste surface is the Manure desk's deadline/alert list (`manure-desk.tsx:209,268,420-440`).
  - Honey is shown as generic apiary scalars on the wrong desk (`neighbours-desk.tsx:285-290,630-660`); there is no honey lot card with hold, withdrawal or bottling state, so a held honey sale is a mystery.
  - The treatment preview is generic: it does not name the product, withdrawal length, earliest legal sale date or the outlets that will refuse (`action-dialog.tsx:130-200`).
  - Quarantine, withdrawal, holds and residue results do carry over in engine state, but the year-boundary UI is a flattened Finance carryover (`carryover-plan.ts:162-213`), not a biosecurity summary that says what stays in force.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
