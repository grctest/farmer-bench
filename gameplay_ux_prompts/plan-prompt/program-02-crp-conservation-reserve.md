# CRP conservation reserve - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-02-crp-conservation-reserve.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You walk a strip of marginal ground along the creek and decide to take it out of crops and put it into conservation. The CRP pays you rent, but it also locks the land into a long commitment and comes with rules you can break. The fantasy is stewardship that also pays - and the grown-up tension of a contract you cannot casually undo.

## Goals

- Make CRP a clear conservation choice with an annual payment and a long land commitment.
- Show which parcels are eligible and why (eligible parcel flag, conflict rules).
- Make the deadline sequence visible: enrol by day 30, report acreage by day 137, payment day 215.
- Make it obvious that CRP does **not** use the ARC/PLC AGI ceiling or payment limit - it has its own rules.
- Explain the planting prohibition: no crops on CRP land.
- Show the acreage spot check (5% tolerance) and its consequences.
- Make the payment appear exactly once and be traceable in the ledger.
- Make a violation or missed deadline recoverable with clear next steps.

## Where it appears

- **Guided Farm:** Finance -> Government programs -> CRP card; farm map with eligible parcels highlighted; Inbox letters ("CRP enrolment open", "Acreage report due", "CRP payment posted"); Plan-queue "Enrol parcel in CRP", "Report CRP acreage"; journal.
- **Manual:** More Tools -> Government programs -> CRP; parcel list; enrolment form; contract file; compliance checklist; payment history.
- **AI cockpit:** parcel eligibility trace, contract timeline, payment posting record, violation events.

## Core loop

1. **Notice** an eligible parcel or a CRP letter.
2. **Inspect** eligibility, payment rate and the multi-year commitment.
3. **Enrol** the parcel by day 30.
4. **Report** acreage by day 137.
5. **Keep** the land compliant - no planting.
6. **Receive** the payment at day 215.
7. **Review** compliance and history each year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open CRP file | Programs card -> CRP | - | Terms, deadlines, eligible parcels |
| Check parcel | Map -> Parcel | Parcel | Eligibility and conflicts explained |
| Enrol parcel | File -> Enrol | Parcel, acres | Contract recorded by day 30 |
| Report acreage | File -> Report acreage | Acres | Reported by day 137 |
| Close documents | File -> Documents | Checklist | Required paperwork closed |
| Read payment | Inbox -> CRP statement | - | Payment and posting day |
| View contract | File -> Contract | - | Commitment years, obligations |
| View history | File -> History | - | Payments and compliance events |

- The enrol form picks a parcel from a picker grouped Eligible/Ineligible with the reason on each ineligible row, carries a bounded whole-acre field (0 to the parcel's acres, unit chip "acres", defaulted to the eligible acres), and the contract term is read-only text, not a choice the player can shorten.

## Screens and panels

- **CRP card:** enrolled acres, annual payment, contract years remaining, next deadline, compliance status.
- **Parcel map:** eligible parcels outlined with a conservation glyph; each parcel card shows eligibility, conflict status and payment rate.
- **Commitment card:** "10-year-style commitment" with a clear locked indicator and a plain explanation of what it means.
- **Deadline timeline:** day 30, day 137, day 215.
- **Compliance checklist:** no crop planting on CRP, maintain cover, required documents; each with pass / at risk / violation.
- **Payment statement:** amount, posting day, ledger link, and "paid once this year".
- **Rules comparison:** a small note "CRP has its own rules - the ARC/PLC income ceiling and payment limit do not apply here."
- **Empty state:** "No eligible parcels - improve a marginal area or check the map."

## Feedback and consequences

- **Before enrolling:** payment rate, contract length, the lock warning and the planting prohibition.
- **Before reporting:** the 5% spot tolerance and what an inaccurate report risks.
- **After each step:** stamped status, Inbox letter and journal line.
- **Violation:** "You planted on CRP land - this is a program violation. The payment may be withheld and the contract reviewed." Non-destructive, with the next step.
- **Spot check failure:** "Acreage differs by more than 5% - payment withheld pending correction."
- **Payment:** one ledger line and one statement at day 215: "CRP payment $3,200 posted."
- **Duplicate:** "This year's CRP payment was already issued."
- **No AGI gate:** the eligibility panel never shows an AGI or payment-limit meter for CRP.
- **The deal before the trigger:** the enrol form shows parcel, acres, annual payment, contract years and the planting prohibition in one block before the deliberate second confirmation, with the payment labelled "annual estimate".
- **In-dialog receipt:** the enrol result stays in the dialog as a dated contract entry ("Enrolled 148 acres, day 12") with years remaining, the obligations list, "View contract" and "Done"; the payment statement is the annual receipt with amount, posting day and ledger link.

## Progression and unlocks

- Appears once the player owns eligible land.
- Tutorial: identify an eligible parcel -> enrol -> report -> read the payment.
- Later: balance conservation income against crop income, stay violation-free for the contract, and compare parcels.
- The contract file becomes a long-running record.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Ineligible parcel | "This parcel is not CRP-eligible." | Check the map or improve the parcel |
| Parcel conflict | "This parcel is committed to another use." | Choose another parcel |
| Planting on CRP | "Planting on CRP land is a violation." | Stop use; contact the program office; payment may be withheld |
| Missed enrolment | "Day-30 deadline missed." | Late-filing path or next sign-up |
| Missed acreage report | "Day-137 report missing." | File late if allowed; note risk |
| Spot check failed | "Acreage differs more than 5%." | Correct the report |
| Documents open | "Close documents before payment." | Finish the checklist |
| Duplicate payment | "Already paid this year." | View history |
| Unknown parcel | "Parcel not found." | Refresh the map |

## Workers and automation

- The conservation planner or accountant can summarise the contract and deadline.
- Optional reminder: "Alert 10 days before each CRP deadline".
- A plan-queue chore can prepare documents; the player submits.
- No automatic enrolment and no auto-exit from the commitment.

## Accessibility and comfort

- Keyboard path through map, parcel card and forms.
- Deadlines use icon + text + color; a table lists them.
- Units: $, acres, years, days, percentages.
- Commitments and violations use plain sentences, not jargon.
- Screen-reader labels for the parcel map (list alternative) and the timeline.
- Reduced motion.
- The parcel map has a keyboard path as a list: Tab walks parcel rows (acres, eligibility, conflict), Enter opens the parcel card, and the map itself is decorative with the list as the accessible equivalent; Escape closes the card and returns focus to its row.
- At 360 px the parcel cards stack in one column with no horizontal overflow, parcel rows and timeline milestones are 44 px, and axe is clean on the CRP file and the enrolment form; the accessible names match the visible parcel labels and status words.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel can be set aside from crops and that a contract can run for several years.
- **Likely misconception:** CRP is the same as ARC/PLC with the same income limits. The rules comparison must say CRP has its own rules and no AGI or payment-limit meters.
- **First success:** enrol one eligible parcel and see the annual payment and contract years remaining on the CRP card.
- **Teaching order:** eligible parcel, payment rate, multi-year commitment, planting prohibition, deadlines, then the payment.
- **Safe practice:** the commitment confirmation is a deliberate second step, and the parcel map shows the land before it locks.

## Usability risks

- **Planting on CRP land** - prevention: the parcel is marked locked and excluded from the planting form's picker; recovery: the violation card says stop use, contact the office and expect the payment to be withheld - never a silent fine.
- **Not realising the commitment length** - prevention: the commitment card appears before enrol; recovery: the contract file shows years remaining and obligations; there is no auto-exit.
- **Missing the day-137 acreage report** - prevention: timeline countdown plus Inbox letter; recovery: file late if allowed, with the penalty risk stated.
- **Looking for an AGI meter that does not exist** - prevention: the rules note sits beside the eligibility panel; recovery: the panel never shows ARC/PLC limits.
- **A planted parcel silently accepted or silently refused** - prevention: the planting picker omits CRP parcels and a planted CRP parcel shows a named violation card with the rule, the payment at risk and the next step; recovery: stop use, contact the office, and the contract file keeps the event.
- **A parcel with no payment rate read as $0 annual payment** - prevention: an unset rate shows "rate not published" on the parcel card and the commitment card, never $0; recovery: the file explains when the rate gets set.

## Emotional experience and pacing

- **Before:** stewardship pride with a mild worry about the lock.
- **During:** deliberate, contract-like, a little solemn.
- **After:** satisfaction from conservation income; honesty when a violation is flagged.
- **Peak and ending:** the annual payment posting is the peak; the yearly compliance review is the ending. Remove the fear of an invisible violation.

## Juice and feedback moments

- **Parcel enrolled** (level 2): the parcel outline fills with the conservation glyph and the contract card stamps; reduced motion: static glyph; sound: soft pencil scratch, opt-in.
- **Payment posted** (level 2): the statement line appears with the amount and posting day; reduced motion: final values; sound: mail chime, opt-in.
- **Violation flagged** (level 1): an amber banner names the rule and the next step, never alarm red; reduced motion: same text and icon; sound: none.

## Open questions

- How legible is a multi-year commitment in a game that runs season by season - should the timeline show seasons instead of years?
- Does the planting prohibition need an in-world fence visual, or is a locked parcel enough?
- What makes a student choose CRP over cropping marginal ground?

## Acceptance criteria

- [ ] A student can find an eligible parcel, enrol, report and receive a payment without JSON.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules.
- [ ] The three deadlines are visible with consequences.
- [ ] The spot-check tolerance and failure path are understandable.
- [ ] The payment posts exactly once and is traceable.
- [ ] The AI cockpit explains eligibility and payment posting.
- [ ] The parcel map has a text-equivalent list and every parcel is reachable by keyboard.
- [ ] The enrolment form previews acres, annual payment, contract years and the planting prohibition before the second confirmation.
- [ ] The enrol result is an in-dialog receipt with a dated contract entry and next step, in one shell with the file and statement.
- [ ] An ineligible or conflicting parcel states its reason in the picker; an unset rate reads "rate not published", never $0.
- [ ] At 360 px the CRP file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the planting-on-CRP violation path.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.
