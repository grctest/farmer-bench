# Ecosystem-credit stacking farmer (credits as the enterprise) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - ecosystem records reach the Programs and Certification desks (`programs-desk.tsx:453-791`, `certification-desk.tsx:16-17`), a `Settle ecosystem credits` action exists (`action-catalog.ts:1282-1287`), and easement clawback previews are already projected (`protocol.ts:1941-1953`), but there is no Credits desk, claim map, evidence timeline, verification wizard, permanence ledger or credit payment receipt.

## What the prompt asks for

- Enroll deliberately: join the carbon, water-quality and biodiversity programs and see what each pays and demands.
- Map every practice to exactly one program: a claim map that makes stacking visible and impossible to fudge.
- Keep evidence current: dated records tied to real field actions, a completeness ring and an expiry warning per program.
- Verify once per program-year: a deadline-driven verification that returns a receipt, not a vague "submitted".
- Get paid once: one credit payment per verified program-year, with no duplicate across programs.
- Respect permanence: keep a reserve against a later reversal, and see a clawback as a debit - not a surprise.
- Re-enroll cleanly: a second season starts fresh without carrying last year's payment forward.
- A Credits desk with three program cards, a claim map, an evidence timeline, a verification wizard, a permanence ledger and a payment receipt; suggestion cards for missing or stale evidence; journal and inbox lines for every verification and clawback.
- The claim map as a real keyboard table; icon-plus-word evidence states; full dates plus relative age; reduced-motion ring; 8th-grade explanations of permanence, clawback and program-year.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credits desk with three program cards | no | n/a | no | No Credits desk (`office-dialog.tsx:64-230,252-281`); the Programs desk lists records grouped by kind (`programs-desk.tsx:453-791`) and the Certification desk filters `ecosystem` records too (`certification-desk.tsx:16-17`) |
| Claim map with one owner per action | no | no | no | No component reads a program owner for a practice; no grid and no duplicate-claim visual |
| Evidence timeline with status and age chip | no | partial | no | Program timeline entries come from `programTimeline` (`program-plan.ts:364-...`, rendered `programs-desk.tsx:163-216`); they are dates and consequences, not evidence rows, and carry no age chip |
| Evidence completeness ring | partial | partial | no | Expected/missing records are text in the audit section (`program-plan.ts:476-553`, `programs-desk.tsx:275-374`); no ring or per-program meter |
| Verification wizard that cites exact records | partial | partial | partial | `Settle ecosystem credits` is a generic action with Field and Credit record inputs (`action-catalog.ts:1282-1287`, `action-fields.ts:897-900`); `ActionDialog` previews the engine result (`action-dialog.tsx:460-500`) but never lists the records a verification will cite |
| Payment receipt with settled lines | partial | partial | partial | Program financials group payment, AGI, limit, premium and clawback and mark a derived remaining as an estimate (`program-plan.ts:256-305`, `programs-desk.tsx:115-160`); the settlement ticket board renders sale receipts only (`market-depth.tsx:468-528`); no credit receipt |
| Permanence reserve and clawback debit | no | no | no | `LandEnterpriseDeskView` publishes `clawbackPreviews` and band `earlyExitClawbackShare` (`protocol.ts:1941-1953`) but only an easement count is rendered (`office-dialog.tsx:421-436`); no reserve ledger |
| Expected range versus settled credit | partial | partial | no | `sales.ecosystem` is `unknown` (`protocol.ts:1418`) shown as a generic `EngineSlice` (`market-desk.tsx:1069-1073`); `MoneyValue` supports estimate/settled states (`game-ui.tsx:226-250`) but no credit line uses them |
| Duplicate-claim refusal naming the owning program | partial | partial | partial | The engine rejects and `explainCode` turns codes into a sentence (`language.ts:377-393`); without a claim map the owning program is not visible before or after |
| Stale evidence refused with a next action | partial | partial | partial | Engine-side refusal plus the journal line and inbox result; no age chip and no re-log shortcut |
| One payment per program-year, clean re-enrollment | no | partial | no | No program-year concept in the UI; re-enrolling means the generic application form (`program-application-wizard.tsx:42-234`) |
| Warnings: stale record, duplicate claim, window closing, reversal | partial | partial | no | Nearest deadline badge and desk deadline lists (`programs-desk.tsx:681-727`); no credits-specific cards |
| Journal/inbox line per verification and clawback | partial | partial | partial | Turn results append to the localStorage journal (`language.ts:553-586`) and the Inbox tab reads entries; no program-year grouping and no clawback card |
| Claim map as a keyboard table | no | no | no | Nothing to operate; the pattern exists for layer tables (`grid-telemetry.tsx:320`) |
| Glossary for permanence, program-year, price basis | partial | partial | partial | `Clawback` (`glossary.ts:721`) and `Reserve` (`:831`) exist; no permanence, program-year or price-basis entry |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Credits desk exists; the enterprise is split across two generic record browsers and one settle action, so a player cannot see the three programs as three things.
- The claim map is absent, which means the single most important lesson - one action, one program - is only taught by a refusal after the fact.
- Evidence is not first-class: `programTimeline` renders deadlines and consequences (`program-plan.ts:364-...`), not the dated evidence rows with complete/missing/stale state the prompt requires.
- `sales.ecosystem` is untyped (`protocol.ts:1418`) and dumped as a nested engine slice (`market-desk.tsx:1069-1073`); credits issued, price basis and payment lines are not turned into a receipt.
- Permanence is invisible: the clawback projection exists for easements (`protocol.ts:1941-1953`) but no component reads it, and no reserve ledger exists for credits.
- Estimates and settled credits are not visually distinct because no credit surface exists; the settlement board's estimate marker (`market-depth.tsx:468-528`) is the pattern to reuse.
- Program-year is not a UI concept: nothing groups evidence, verification and payment by year, so a second payment or a re-enrollment cannot be reasoned about.
- `Settle ecosystem credits` asks for a Field and a Credit record (`action-fields.ts:897-900`) with no evidence review step, so the player commits without seeing what will be cited.
- No glossary entries for permanence or program-year (`glossary.ts` has `Clawback` `:721` and `Reserve` `:831`).

## Proposed UX

- **Credits desk (one Office tab):** three program cards at the top - Carbon, Water quality, Biodiversity - each with practice, enrolled acres, a completeness ring with a number, verification status, next deadline, expected payment range (marked estimate) and permanence window. One card expands; the other two stay summary rows.
- **Claim map:** a real table, practices down the side and programs across the top. A claimed cell names the field and date; an unclaimed cell says "available"; a second claim is impossible because the other cells in that row become disabled with the reason "owned by Water quality". Arrow keys move cells and a cell announces "practice, program, claimed or available".
- **Evidence timeline:** newest first, each row with full date, field, practice, claiming program, status icon plus word (Complete / Missing / Stale), and an age chip ("41 days old"). Stale rows sort first and carry a Re-log button.
- **Verification wizard:** three steps - confirm program-year, review the exact cited records with their dates, submit - with a deadline countdown. Submit returns a receipt with each line settled, not a toast.
- **Payment receipt:** program, program-year, verified practice, credit quantity, price basis, gross, fees, net, cash delta and NAV delta, each line marked settled or estimate.
- **Permanence ledger:** verified credits still at risk, reserve held, reversals detected and clawback posted; a reversal is a persistent amber card with the reason and program-year, never a toast.
- **Re-enrollment:** a program card for the new year reads "2025 paid - start 2026" and resets with the old receipt archived.
- **Primary flow:** enroll -> log one practice -> attach evidence -> verify -> read the receipt -> add a second program and meet the claim map -> permanence review.
- **Empty state:** "No programs yet. Enrolling in one program is enough to start; the claim map will keep each action to a single claim."

## Data and server needs

- Type `sales.ecosystem` (`protocol.ts:1418`) into an `EcosystemDeskView`: program cards (practice, acres, evidence counts, status, deadline, expected range, permanence window), evidence rows (date, field, practice, program, status, age), and receipts (quantity, price basis, gross, fees, net, cash/NAV).
- Publish the claim owner per logged action, or a practice-by-program matrix, so the claim map is engine truth rather than a UI guess.
- Expose the permanence reserve, pending reversals and posted clawbacks as structured rows, reusing the land-enterprise clawback shape (`protocol.ts:1941-1953`).
- Add program-year to the enrollment record and to every evidence, verification and payment row.
- Render `LandEnterpriseDeskView` (`protocol.ts:1941-1953`) in the Land desk, not just its count in a KPI (`office-dialog.tsx:421-436`).
- Extend `PreviewResult.details` for verification with the cited record ids and the settled credit so the Review stage can show them before confirm (`action-dialog.tsx:983`).
- Add guided verbs for enroll, log practice, attach evidence and verify with field/practice pickers (`action-catalog.ts:2657-2688`), instead of the single settle action (`:1282-1287`).
- Keep `redactSeeds`; program ids, dates, credits and cents must survive redaction.

## Accessibility

- The claim map is a real table: arrow keys move cells, each cell has a header relationship to its practice row and program column, and a cell announces "practice, program, claimed or available". `grid-telemetry.tsx:320` shows the table-first pattern the dashboard already uses.
- No colour-only status: complete, stale and missing each carry an icon and a word, matching the storage flags (`storage-desk.tsx:296-320`).
- Units everywhere: credits, acres, dates and dollars, with tabular figures on the receipt.
- Dates are written in full ("12 Mar 2026") and relative age as text ("41 days old").
- Reduced motion removes the ring animation; the completeness number is final (`juice.ts:8-12`).
- 360 px: the claim map keeps its table inside a scroll container with a frozen practice column, and the program cards stack without page overflow.
- 8th-grade copy; "permanence", "clawback" and "program-year" get first-use glossary entries.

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
- **Trust risk: NAV includes credits that may be clawed back** - prevention: the permanence ledger lists at-risk value beside NAV; recovery: a reversal card shows exactly what was debited.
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
- [ ] The verification wizard shows the deal - program-year, cited records, estimate range, permanence window - before submit, and ends in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the verification wizard open: axe is clean for serious/critical violations, the claim map is keyboard-navigable, and 360 px has no horizontal overflow.
- [ ] A test names the stacking rule: one logged action has exactly one owning program, and a program-year cannot pay twice.

## Core dependencies (out of scope)

- Practice eligibility, evidence validation, per-year verification, payment and permanence clawback are engine authority; the UI displays their results and never recomputes them.
- Credit price and NAV booking are engine and catalog truth; the UI shows the settled receipt.
- Program definitions and practice lists come from the catalog; the UI renders them without inventing programs.
- The permanence window and reversal rules are engine rules; the UI explains them in plain language.
