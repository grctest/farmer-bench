# Farm lender - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-17-farm-lender.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The season is expensive and your cash is thin. You sit across the desk from the lender with a folder of documents, hoping for a full operating line - and you learn that the line is earned: file a complete package in the window, keep the covenants at the mid-season check, and don't sell collateral you still owe on. Miss a document and the terms tighten; breach a covenant and you pay for it.

## Goals

- Let the player build a credit relationship: request credit, file a complete six-document package inside the day 1-30 review window, and keep the operating line healthy.
- Make the covenant check at day 306 a real, legible event, with the seven covenants and five thresholds shown as gauges.
- Teach the cost of gaps: an incomplete package means a lower limit and a higher spread; a breach means a waiver fee and a step-up.
- Protect the borrower from silent mistakes: a pledged asset blocks its sale until the lien is released.
- Show the four standing bands and how real behaviour moves terms.

## Where it appears

- **Guided Farm:** Finance -> Lender desk; credit health header; package checklist; review-window timeline; covenant dashboard; pledge and lien-release flows; standing badge; denial / returned-payment / supplier-hold cards.
- **Manual:** credit tool set (`request credit`, `file lender package`, `pledge collateral`, `release lien`, `record credit denial`, `record returned payment`, `clear supplier hold`); package status; covenant results; guarantee quote; lender detail.
- **AI cockpit:** the trace shows the agent reading its working capital, D/NAV and current ratio, filing inside the window, pledging collateral, and facing the day 306 check. A decision line records the terms before and after.

## Core loop

1. **Notice** - a cash-flow card warns of a shortfall and points to the lender desk.
2. **Assess** - the credit header shows working capital, debt-to-NAV, current ratio and capex headroom against the thresholds, with red/amber/green explained in text.
3. **Prepare** - the package checklist lists six documents, their sources (including the accountant's projection), and which are missing.
4. **File** - submit the package inside days 1-30. The preview shows full terms versus the 80% limit and +1 point spread if incomplete.
5. **Manage** - watch the operating-line due day (275) and the covenant check (day 306); pledge collateral when needed; release a lien before selling a pledged asset.
6. **Review** - at day 306 read each covenant result, any waiver fee and the new spread; plan the next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Request credit | Lender desk | Amount, purpose | Opens a credit line application |
| File package | Checklist | Six documents | Completeness determines terms |
| View package status | Lender desk | - | Complete / incomplete, missing list |
| Pledge collateral | Collateral tab | Asset, value | Creates a lien; blocks its sale |
| Release lien | Collateral tab | Asset, settlement | Clears the lien when obligations are met |
| Check covenants | Dashboard | - | Seven results and five thresholds |
| Buy guarantee | Guarantee quote | Confirm | Pays the fee; earns the rate discount |
| Record denial | Action card | Reason, date | Logs a denial with consequences |
| Record returned payment | Action card | Payment, reason | Logs the returned payment |
| Clear supplier hold | Action card | Supplier, proof | Releases the hold with cause |
| Sell pledged asset | Sale outlet | Asset | Blocked until lien release |

- **Request-credit form:** amount is a bounded whole-dollar number (minimum 1, maximum the lender's line cap, step 100) defaulted to the cash shortfall shown on the cash-flow card; purpose is a select of the desk's purposes; both fields carry unit labels ("$", "purpose") and a live "cash after" readout.
- **Pickers over ids:** pledged assets are chosen from a picker labelled with asset name, book value and lien status; documents and covenants are rows with their human names, never schema keys or ids.
- **Money and rate formatting:** every limit, fee and lien amount is dollars with grouped digits; the spread is always written as "points" ("+1 point spread"), never as a bare number.

## Screens and panels

- **Lender desk header:** standing badge (STRONG / STABLE / WATCH / RESTRICTED), current line limit, spread, next deadline, and the four credit metrics as stat chips with threshold markers.
- **Package checklist:** six rows, each with document name, source, status (missing / ready / attached / stale), and a deep link to where the player produces it. A progress ring counts 4 of 6.
- **Review-window timeline:** a season bar with day 1-30 review, day 275 operating-line due and day 306 covenant check; today's marker moves.
- **Covenant dashboard:** seven rows with name, threshold, current value, pass/fail and a plain-language explanation. Five key thresholds are summarised at the top.
- **Collateral ledger:** pledged assets, lien holder, value, release conditions and the sale-blocked badge.
- **Guarantee quote:** "Pay $X to reduce your rate by 2.00%" with the break-even in months.
- **Action cards:** denial, returned payment and supplier hold each explain what happened and the next valid move.

## Feedback and consequences

- **Before filing:** a complete-package estimate and the exact cost of filing incomplete (80% limit, +1 point spread) beside the full-terms option.
- **After filing:** terms update immediately; a journal line records the package.
- **During the season:** deadline reminders at 10 and 3 days; a covenant gauge turns amber before it fails.
- **At day 306:** a results sheet per covenant, the waiver fee ($250) and step-up if breached, and what cures it.
- **Pledge/lien:** a sale of collateral is blocked with the lien amount and a "Release lien" path; never silently netted.
- **Standing:** a band change is announced with the events that moved it.
- **Filing receipt:** filing ends in an in-dialog receipt - package status, line limit before → after, spread before → after, the 80% / +1 point terms if incomplete, and the next deadline - staying until dismissed.
- **Deal before commitment:** the file dialog shows both options side by side (complete terms vs 80% limit + 1 point), the cash and collateral involved, and the exact documents still missing, before the player files.

## Progression and unlocks

- Unlocks when cash first runs low or a big purchase needs financing.
- First task: file a complete package in the window.
- Later layers: guarantee decisions, collateral management, recovering from a breach, and building toward a STRONG band.
- Complexity grows with the farm's balance sheet, not with hidden paperwork.

## Failure and recovery

- **Filed after day 30:** "The review window has closed. You can still file, but expect the incomplete package terms." with the numbers.
- **Incomplete package:** 80% limit and +1 point spread, listed explicitly on the filing receipt.
- **Breach at day 306:** $250 waiver fee, +1 point step-up, and the cure path with the deadline.
- **Rollover refused:** "The lender will not roll over an incomplete package or an open breach." with the fix.
- **Insufficient collateral / over-pledge:** shows eligible collateral and the shortfall.
- **Sale of pledged asset:** blocked with the lien and release path.
- **Returned payment / supplier hold:** card with cause and resolution, not a mystery.
- Every rejection is specific and leaves cash and NAV intact.

## Workers and automation

- The lender binds no crew, field or machine; the desk says so, so students don't hunt for a worker to assign.
- Standing and terms are counterparty state; the desk shows them next to your credit metrics.
- The plan queue can chain "get accountant projection -> file package -> pledge collateral" with a preview.
- In AI mode the agent may file, pledge or accept terms; the cockpit shows the metric checks and the chosen trade-off.

## Accessibility and comfort

- Covenant gauges pair a number, a threshold and a word; red/amber/green is never the only signal.
- The season timeline has a text list of deadlines beside the bar.
- Money in dollars; ratios as "0.6 (limit 0.6)" with a hint; percentages labelled as spread.
- The package checklist is a real list with statuses read by screen readers.
- Dialogs trap focus and return it; the filing receipt is announced.
- Reduced motion removes sliding timeline markers; the date text remains.
- The desk is fully keyboard operable: the package checklist is a list of real links, the filing dialog opens focused on the first missing document, Escape closes with a discard guard, and focus returns to the checklist.
- At 360 px the metric chips, checklist and covenant rows stack in one column with no horizontal overflow; row-level actions are 44 px targets.
- Axe reports no serious or critical violations on the desk with the filing dialog open; covenant gauges carry their pass/fail word in the accessible name, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and a simple ratio, and knows the lender has a review window.
- **Likely misconception:** "an incomplete package just delays the loan." It still files, but at the 80% limit and +1 point spread, and the desk shows both options side by side.
- **First success:** assemble all six documents and file a complete package inside days 1-30, then see the terms update.
- **Teaching order:** the credit metrics, the package checklist, the review timeline, covenants, then collateral and liens.
- **Safe practice:** the package status and the covenant dashboard are read-only until filing, so a student can study the thresholds first.

## Usability risks

- **Filing incomplete without realising the cost** - prevention: the preview shows full terms versus 80% limit and +1 spread; recovery: the filing receipt lists exactly what was incomplete.
- **Selling pledged collateral** - prevention: the collateral ledger shows the sale-blocked badge and lien holder; recovery: the sale is blocked with the lien amount and a release path, never silently netted.
- **Missing the day 306 covenant check** - prevention: gauges turn amber before failing and reminders fire at 10 and 3 days; recovery: the results sheet lists the waiver fee, step-up and the cure path.
- **Treating red/amber/green as the only signal** - prevention: every metric chip pairs a number, a threshold and a word; recovery: the covenant row explains each result in plain language.
- **A missing metric read as zero** - prevention: a covenant with no value yet says "not measured yet" with its source, never "0"; recovery: the row links to where the value comes from.
- **A filed package that never appears to finish** - prevention: each checklist row shows missing / ready / attached / stale and the progress ring; recovery: an attached-but-stale document links back to its source with a re-attach path.

## Emotional experience and pacing

- **Before:** financial anxiety - the season is expensive and cash is thin.
- **During:** responsible stewardship, assembling documents and watching deadlines.
- **After:** relief at a healthy line, or accountability at a breach with a cure plan.
- **Peak and ending:** filing the complete package is the peak; the day 306 covenant sheet is the ending. Remove the feeling that the lender is an opponent instead of a relationship.

## Juice and feedback moments

- **Package progress ring** (level 1): the ring counts documents ("4 of 6") as each is attached; reduced motion: same count; sound: none.
- **Terms update after filing** (level 2): the line limit and spread settle on the header with a journal line; reduced motion: final values; sound: stamp click, opt-in.
- **Covenant check** (level 3): each gauge resolves to pass or fail with its explanation; reduced motion: final states; sound: none.
- **Lien block on sale** (level 1): the sale stops with the lien amount and release button; reduced motion: same; sound: none.

## Open questions

- Do students understand spread and limit as money, or do the terms need a dollar example?
- Is the day 306 check far enough away to feel like a real planning horizon?
- Should a breach be recoverable within the year, or is next-year planning the honest lesson?

## Acceptance criteria

- [ ] A student can file a lender package inside the window and see their terms change.
- [ ] The six documents and their sources are visible, with missing items clearly marked.
- [ ] An incomplete package shows the 80% limit and +1 point spread before and after filing.
- [ ] The day 306 check lists each covenant's result and any waiver fee.
- [ ] A pledged asset cannot be sold until the lien is released, and the path is clear.
- [ ] The guarantee quote shows both the fee and the rate discount with a break-even.
- [ ] Standing bands move on real events and are visible.
- [ ] Fees and spreads post once and survive the year boundary.
- [ ] Denial, returned payment and supplier hold each have a specific recovery path.
- [ ] No raw tool name, package id or JSON appears on the desk; documents and covenants are named in the lender's words.
- [ ] The filing preview shows complete terms and the incomplete terms side by side before the player files.
- [ ] The filing receipt states the line limit and spread before → after, and remains on screen until dismissed.
- [ ] The request-credit amount is bounded, defaulted to the shortfall and labelled in dollars.
- [ ] A 360 px render of the desk has no horizontal overflow, and axe reports no serious or critical violations with the filing dialog open.

## Core dependencies (out of scope)

- Credit pricing, covenant math, collateral valuation and the guarantee economics are engine-owned. The UX presents them faithfully.
- The lender catalog is a stub with no named lender; a named provider identity would be catalog/content work.
- Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces.
