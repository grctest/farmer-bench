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

## Acceptance criteria

- [ ] A student can find an eligible parcel, enrol, report and receive a payment without JSON.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules.
- [ ] The three deadlines are visible with consequences.
- [ ] The spot-check tolerance and failure path are understandable.
- [ ] The payment posts exactly once and is traceable.
- [ ] The AI cockpit explains eligibility and payment posting.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.
