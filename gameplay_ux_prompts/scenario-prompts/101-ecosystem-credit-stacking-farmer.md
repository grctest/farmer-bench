# Ecosystem-credit stacking farmer (credits as the enterprise) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`. Focus: the Guided Farm experience of earning carbon, water-quality and biodiversity credits from verified practices - and defending them against clawback.

## Player fantasy

Your harvest is proof. You plant a habitat strip, manage nutrients and cover the soil, and each action becomes a dated record that a verifier can accept or reject. The money arrives not from a crop buyer but from three programs that trust your evidence - and can take it back years later. You want to feel like a steward whose paperwork is as honest as the work, and whose three income streams stack without ever double-claiming the same action.

## Goals

- **Enroll deliberately**: join the carbon, water-quality and biodiversity programs and see what each one pays and what each one demands.
- **Map every practice to exactly one program**: one action, one claim - a claim map that makes stacking visible and impossible to fudge.
- **Keep evidence current**: dated records tied to real field actions, with a completeness ring and an expiry warning per program.
- **Verify once per program-year**: a deadline-driven verification that returns a receipt, not a vague "submitted".
- **Get paid once**: one credit payment per verified program-year, with no duplicate across programs.
- **Respect permanence**: keep a reserve against a later reversal, and see a clawback as a debit - not a surprise.
- **Re-enroll cleanly**: a second season starts fresh without carrying last year's payment forward.

## Where it appears

- **Guided Farm:** a Credits desk on the farmstead map with three program cards, a claim map, an evidence timeline, a verification wizard, a permanence ledger and a payment receipt; suggestion cards for missing or stale evidence; journal and inbox lines for every verification and clawback.
- **Manual:** the programs tool group - enroll, log a practice, attach evidence, verify a program-year, read the claim map - with field and practice pickers instead of free-text ids; brief here.
- **AI cockpit:** a credits view showing each verify call, the program-year it targeted, the evidence it cited and any rejected call with its code; brief here.

## Core loop

1. **Notice** a program card: evidence missing, a record going stale, a verification window opening or a permanence reversal.
2. **Choose** the practice and the program that will claim it - the claim map shows the single owner before you commit.
3. **Confirm** a preview of the claim: which program, which field, which dated record, the credit range (an estimate) and the evidence still needed.
4. **See** the evidence row stamp into the timeline and the completeness ring move; at verification, a receipt with the settled credit and payment.
5. **Plan** the next program-year - whether to re-enroll, which practice to repeat, and how much to hold back for permanence.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Enroll in a program | Credits desk > Program card | Program, fields, practice | Creates an enrollment with a program-year and evidence requirements |
| Log a practice | Credits desk > Evidence timeline | Field, practice, date | Adds a dated record that is eligible for exactly one program |
| Attach evidence | Evidence row > Attach | Record, note, supporting entry | Completes the row; a stale or hand-built record is refused |
| Read the claim map | Credits desk > Claim map | - | A practice-by-program grid with a single owner per action |
| Verify a program-year | Program card > Verify | Program, year | Runs verification; returns a receipt or a specific refusal |
| Read a payment | Receipt > Payment | - | Credit quantity, price basis, cash and NAV movement |
| Set a permanence reserve | Permanence ledger > Reserve | Amount | Holds value against a future reversal |
| Re-enroll | Program card > Re-enroll | Program, year | Starts a fresh program-year with no carried payment |
| Set a permanence reserve (detail) | Permanence ledger > Reserve | Dollar amount bounded 0 to the verified credit value and defaulting to the program's minimum reserve; the program-year picker lists verified years only, labelled by program and receipt date | Holds value against a future reversal; an amount above the verified value is explained inline with the bound |

## Screens and panels

- **Program cards (three):** Carbon, Water quality, Biodiversity - each with practice, enrolled acres, an evidence completeness ring, verification status, next deadline, expected payment range and a permanence window.
- **Claim map:** a matrix of practices down the side and programs across the top; a claimed cell shows the field and date, an unclaimed cell shows "available"; two claims on one action is visually impossible.
- **Evidence timeline:** newest first, each row with date, field, practice, claiming program, evidence status (complete, missing, stale) and an age chip.
- **Verification wizard:** a three-step panel - confirm program-year, review evidence, submit - with a deadline countdown and the exact records that will be cited.
- **Payment receipt:** program, program-year, verified practice, credit quantity, price basis, gross, fees, net, cash and NAV delta, each line marked settled.
- **Permanence ledger:** verified credits still at risk, the reserve held, reversals detected and any clawback posted.
- **Empty state:** "No programs yet. Enrolling in one program is enough to start; the claim map will keep each action to a single claim."

## Feedback and consequences

- **Before commitment:** which program will own the claim, the expected credit range (labelled an estimate), the evidence still missing, the verification deadline and the permanence window.
- **After commitment:** an evidence row in the timeline, a receipt with the settled credit and payment, and the cash and NAV deltas.
- **Warnings:** evidence missing, a record stale by date, a duplicate claim attempt, a verification window closing, a reversal detected.
- **Never hide:** that a credit is an estimate until verified, that a payment can be clawed back, or which program owns an action.
- **Always separate:** the estimate range on the program card from the settled number on the receipt.
- **The deal is visible before commitment:** the verification wizard's Review step restates program, program-year, the exact records that will be cited, the credit range (an estimate), the deadline and the permanence window.
- **In-dialog receipt:** verification ends with a receipt in the dialog - seal, credit quantity, price basis, gross, fees, net, cash and NAV deltas, each line marked settled - and "Verify another".

## Progression and unlocks

- **New player:** one program, one practice, one evidence row, one verification.
- **First stack:** a second program enrolls and the claim map becomes the central lesson - the same action cannot feed two programs.
- **Mid game:** a third program, a full year of evidence, the permanence reserve.
- **Late game:** re-enrollment, a reversal drill, and a multi-year credits ledger inside NAV.
- **Complexity grows by evidence count, not by new currencies:** the three programs stay the same three.

## Failure and recovery

- "This action is already claimed by the Water-quality program. File a different practice for Carbon." -> open the claim map.
- "The biodiversity evidence is stale: the record is dated 41 days before the practice." -> re-log with a current record.
- "The verification window closes in 3 days and two records are incomplete." -> open the evidence timeline filtered to the program.
- "A reversal was detected on the 2025 carbon credits. $X clawback posted against the permanence reserve." -> a persistent card, never a toast.
- "This program-year has already been paid. A new payment needs a new enrollment." -> re-enroll.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- The practice work itself is field work: planting, nutrient management and habitat maintenance appear as ordinary work orders with the owner or crew assigned.
- Evidence logging is an owner task with an hour cost; a hired advisor can pre-fill a row but the player confirms the claim.
- Verification is a scheduled appointment, shown on the plan queue with the deadline and the records it will cite.

## Accessibility and comfort

- The claim map is a real table: arrow keys move cells, a cell announces "practice, program, claimed or available".
- No color-only status: evidence complete, stale and missing each carry an icon and a word.
- Units everywhere: credits, acres, dates and dollars, with tabular figures on the receipt.
- Dates are written in full ("12 Mar 2026") and relative age is shown as text ("41 days old").
- Reduced motion removes the ring animation; the completeness number is final.
- 8th-grade copy; "permanence", "clawback" and "program-year" are explained on first use.
- 360 px width is the reference phone: the claim map keeps its table inside a scroll container with a frozen practice column, and the program cards stack without page overflow.
- Every target is at least 44 px, axe reports no serious or critical violations with the verification wizard open, and each control's accessible name matches its visible label ("Verify program-year", not "verify").

## Player mental model and learnability

- **Prerequisites:** the student knows a credit is paid for a verified practice, and that records have dates.
- **Likely misconception:** that doing a good practice earns money automatically, or that one action can be sold to several programs. The claim map and the evidence timeline correct both: money needs a record, a verification and a single owner.
- **First success:** logging one action and watching it claim exactly one program.
- **Teaching order:** enroll, log one practice, attach evidence, verify, read the receipt, then add the second program and meet the claim map, then permanence.
- **Safe practice:** practice mode with one program; evidence rows are editable until verification, and a verification can be previewed without submitting.

## Usability risks

- **One action is believed to fund three credits** - prevention: the claim map assigns a single owner and the log form shows the claim before commit; recovery: the duplicate refusal names the owning program.
- **A stale record is accepted as current** - prevention: an age chip on every row and a stale refusal; recovery: re-log with a fresh dated record.
- **An expected payment is treated as cash** - prevention: program cards say "estimated range" and only receipts say "settled"; recovery: the receipt and NAV delta show the truth.
- **Trust risk - NAV includes credits that may be clawed back** - prevention: the permanence ledger lists at-risk value beside NAV; recovery: a reversal card shows exactly what was debited.
- **An unverified program shows a $0 payment range** - prevention: "not estimated yet" with the reason (no verification), never $0; recovery: the verify step shows what will be measured.
- **The reserve field accepts more than the verified credit value** - prevention: bounded input with the verified value and program minimum shown as helper text; recovery: the inline message names the bound and the ledger explains it.

## Emotional experience and pacing

- **Before:** idealism and a little suspicion of paperwork.
- **During:** meticulous attention - each row is small, each deadline is real.
- **After:** vindication when verification returns a receipt; sober resolve when a reversal lands.
- **Peak and ending:** the peak is the first verified payment across all three programs; the ending is the permanence review, where the player sees what survived. Remove the feeling of busywork: every row must visibly matter to a payment.

## Juice and feedback moments

- **Evidence row stamps to a program** (level 1): the row takes its program tag and the ring count increments; reduced motion: tag and number appear at once; sound: none.
- **Verification receipt** (level 3): the three program lines settle one at a time and the net counts to its final value; reduced motion: final receipt; sound: a warm paper stamp, opt-in.
- **Clawback** (level 2): the permanence ledger shows the debit in amber with the reason and the program-year; reduced motion: static debit; sound: one low note, opt-in.
- **Re-enrollment** (level 1): the program card resets to a fresh year with the old receipt archived; reduced motion: static; sound: none.

## Open questions

- How much evidence burden is teachable before the credits desk becomes a filing simulator?
- Should the permanence reserve be player-chosen or an automatic percentage - and does choosing teach the risk better?
- Can a clawback ever be insured or appealed, and would that make the lesson richer or softer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The claim map shows a single owning program for every logged action.
- [ ] A stale or hand-built evidence record is refused with a reason and a next action.
- [ ] A program-year pays at most once, and the receipt shows the settled number.
- [ ] A reversal posts a visible clawback against the permanence reserve.
- [ ] Re-enrollment starts a fresh year without carrying the previous payment.
- [ ] Estimates and settled credits are visually distinct everywhere.
- [ ] Any credit value the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or id appears on the Credits desk; programs, fields and program-years are pickers labelled by name, crop and year.
- [ ] Every number (credits, acres, reserve, price basis, payment) is bounded, unit-labelled and marked estimate or settled; a missing estimate says "not estimated yet", never $0.
- [ ] The verification wizard shows the deal - program-year, cited records, estimate range, permanence window - before submit, and ends in an in-dialog receipt.
- [ ] With the verification wizard open: axe is clean for serious/critical violations, the claim map is keyboard-navigable, and 360 px has no horizontal overflow.
- [ ] A test names the stacking rule: one logged action has exactly one owning program, and a program-year cannot pay twice.

## Core dependencies (out of scope)

- Practice eligibility, evidence validation, per-year verification, payment and permanence clawback are engine authority; the UI displays their results and never recomputes them.
- Credit price and NAV booking are engine and catalog truth; the UI shows the settled receipt.
- Program definitions and practice lists come from the catalog; the UI renders them without inventing programs.
- The permanence window and reversal rules are engine rules; the UI explains them in plain language.
