# Ecosystem credit sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine really does enroll, verify, settle, expire and claw back ecosystem credits, and the Programs desk has honest financial, timeline, spot-check, audit and NAV sections for program records; but ecosystem records are never shown in that desk, the credit slice deliberately reports zero quote and zero evidence, and only settle has a guided action while enroll, verify and cancel are generic specialist tools, so the loop has no designed UI.

## What the prompt asks for

- Environmental practice pays visibly: enroll a field, collect evidence, verify, sell.
- Credits shown as units with a program, a rate and a value - not vague "eco points".
- Honest evidence: a soil test or fresh imagery is required, and the gate says which.
- Clawback and expiry as real risks with dates and amounts.
- The two payment paths (manual sale and automatic settlement) reconciled so a credit is paid once and never twice.
- An Ecosystem programmes card, an enrolled-field card, an evidence checklist, a credit balance, a clawback alert and an expiry calendar.
- A credit ledger with status and payment path, and a "paid twice?" guard message when paths overlap.
- Warnings for stale evidence, imminent expiry and credits already scheduled for auto-settlement.
- A NAV note explaining whether credit value shows in net worth and where.
- An empty state when no ecosystem programmes are enrolled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme board with practice, rate and term | no | partial | no | Catalog programmes only in the enroll tool `programs.ts:1524-1535`; the wizard lists records, not programmes `program-application-wizard.tsx:52-59` |
| Enrolled-field card with evidence checklist | no | partial | no | Ecosystem records are kind `record` and excluded from Programs `programs-desk.tsx:29-30`; checklist from program fields `program-plan.ts:184-191` |
| Evidence source, date and freshness | no | partial | no | Verify takes `fieldId`, `loggedActions`, `practice` `advanced-systems.ts:2052-2100`; no dates or freshness in the UI |
| Verify and issue credits at a program rate | partial | partial | no | `verify_ecosystem_credits` `advanced-systems.ts:2052-2130` is only a generic specialist action `action-catalog.ts:1262-1277` |
| Credit ledger with status, value and payment path | no | no | no | Slice `observe-views.ts:1359-1375` hardcodes `settlementQuoteCents: 0`, `evidenceLogged: 0`; rendered `market-desk.tsx:731` |
| Manual sale posts cash | partial | partial | no | Settle action `action-catalog.ts:866-870`; engine `advanced-systems.ts:2134-2210` |
| Automatic settlement recorded and labeled | no | no | no | Night hook `ecosystem-markets.ts:660-730`; no UI shows the path |
| Paid-twice guard | no | no | no | Engine guards `ecosystem-markets.ts:359-365,680-700`; no overlap message in the UI |
| Clawback alert with amount, reason, due date | partial | no | no | Program-record clawback rows `programs-desk.tsx:106-152` (Guided desk only); `program-plan.ts:220-240,346-356`; no due date or pay verb |
| Expiry calendar | partial | no | no | Per-record timeline `programs-desk.tsx:154-206` (Guided desk only); no calendar or list across credits |
| NAV note for credit value | partial | no | no | `NavDeltaSection` `programs-desk.tsx:367-417` (Guided desk only); ecosystem credit NAV never shown |
| Model's enrollment, evidence, verification and sale | no | no | no | Transcript tool names only `protocol.ts:270-277`; these tools map to `other` `decision-trace.ts:85-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- Ecosystem records are invisible where the player looks for them. They live in `state.ecosystemMarkets.records` and are walked as kind `record` (`records.ts:78-83,178-231`), while the Programs desk only accepts `/program|application|certif|lease|easement|policy|audit|chain/` (`programs-desk.tsx:29-30`), so the rich `ProgramRecordSections` never see a credit record.
- The credit slice is a placeholder. `observe-views.ts:1359-1367` maps each record with `settlementQuoteCents: 0` and `evidenceLogged: 0` regardless of the real record, then `EngineSlice` collapses the array to `records N rows` (`market-depth.tsx:594-611`; `market-desk.tsx:731`), so no unit, status or value is ever visible.
- Only one verb of the loop has a guided definition: `settle_ecosystem_credits` (`action-catalog.ts:866-870`); `enroll_ecosystem_market_season` (`programs.ts:1511`), `verify_ecosystem_credits` (`advanced-systems.ts:2052`) and `cancel_ecosystem_enrollment` (`programs.ts:1691`) appear only as generic specialist actions in the tool index (`action-catalog.ts:1262-1277`), each a raw schema form with no programme sheet or evidence checklist.
- The two payment paths can pay different amounts. Manual settle pays the current program price times issued credits (`advanced-systems.ts:2165-2170`), while the night hook pays the quote recorded at verification when the record expires (`ecosystem-markets.ts:683-706`). No ledger row says which path owns a credit.
- Clawback is severe but quiet: a permanence breach charges twice the amount paid (`ecosystem-markets.ts:784-810`), yet there is no dated alert, no due day and no pay action; the Programs desk only shows it if a program-kind record happens to carry the field (`programs-desk.tsx:106-152`).
- Evidence freshness is not modeled in the UI: verification binds a claim to a field and logged actions (`advanced-systems.ts:2070-2100`), but the checklist is a list of key names (`program-plan.ts:184-191`), with no source, date or stale marker.
- The programme list in the wizard is records, not the open catalog programmes (`program-application-wizard.tsx:52-59`; `programChoices` `program-plan.ts:94-110`), so a new student cannot discover an ecosystem programme from the board.
- Expiry is a night hook with a notice (`ecosystem-markets.ts:660-730`), not a calendar; the record's `endsDay` is buried in a fields dump capped at 14 keys (`records.ts:125`).
- No glossary entries for acre-year, CO2e, credit, permanence or clawback (`glossary.ts:18-427`).

## Proposed UX

- **Ecosystem programmes card** (Programs tab, above the record lists): programme rows with a leaf icon, practice, `rate $X/ac-year`, contract term, and `Open` or `Closed`. Each opens a short sheet: what the practice is, what evidence it needs, the term and permanence obligation, and `Enroll a field`.
- **Enrollment card** (per ecosystem record): field and practice, acres, status chip (`pending`, `enrolled`, `verified`, `rejected`, `expired`, `cancelled`), expected credits and value, and the evidence checklist - `Soil test - filed day 120, fresh`, `Imagery - day 140, fresh`, `No-till passes - 3 filed` - each with source, date and a `Collect` action when stale or missing.
- **Verification moment**: `Verify credits` becomes a small ceremony - the credit counter ticks to the issued number, the program badge stamps `verified`, and a line shows the measurement-uncertainty haircut (`Gross 45.2 -> issued 42.0 after 7% uncertainty`).
- **Credit ledger** (table): program, units and unit name, value, status, `Payment: manual sale` or `Payment: auto at expiry`, and date. A banner appears when a record is both verified and scheduled for expiry settlement: `This credit is scheduled for auto-settlement. Selling it now would be the same credit - choose one path.`
- **Clawback alert card**: amber, with `Permanence breach on field 7`, `Repay $2,400 (2x the $1,200 paid)`, `Due in 10 days`, and `Pay clawback` showing the cash balance.
- **Expiry list**: credits by expiry date with days remaining, grouped `This season` / `Later`, each row linking to its ledger entry.
- **NAV note**: one line in the ledger footer, `Credit value is not in NAV until paid` or `Verified credits add $X to NAV`, matching what scoring actually does.
- **Primary flow**: Programs > Ecosystem programmes > programme sheet > enroll a field > evidence checklist > verify > ledger > settle or wait for auto > clawback/expiry review.
- **Empty state**: `No ecosystem programmes enrolled. Eligible practices pay per acre-year.` with one eligible field chip.

## Data and server needs

- Project ecosystem records as a typed `ecosystem` desk view (id, programId, fieldId, practice, status, acres, credits and unit, registry fee, uncertainty, permanence years, ends day, settled year/day, note, payment path) instead of kind `record` (`advanced-systems-state.ts:294-325`).
- Replace the hardcoded zeros in `observe-views.ts:1359-1367` with the real quote and evidence counts, and type `sales.ecosystem` (`protocol.ts:815` is `unknown`).
- Add enroll, verify and cancel to the guided action definitions, or build one `Ecosystem programme` wizard that drives them (`action-catalog.ts:48-947`).
- Expose the catalog ecosystem programmes to the wizard, not only records (`programs.ts:1524-1535`).
- Label each credit's payment path (`manual` vs `auto at expiry`) and the amount each would pay, from `settlementQuoteCents` and the current program price (`ecosystem-markets.ts:683-706`; `advanced-systems.ts:2165-2170`).
- Emit a clawback preview with amount, reason and due day, and a pay action that debits cash (`ecosystem-markets.ts:784-810`).
- Provide evidence items with source, date and freshness in the verification projection rather than raw `loggedActions` strings (`advanced-systems.ts:2070-2100`).
- Add glossary entries for acre-year, CO2e, credit, permanence and clawback (`glossary.ts:18-427`).

## Accessibility

- Keyboard path: Programs > Ecosystem programmes > programme sheet > enroll > evidence item > verify > ledger row > settle.
- Status uses text plus icon (`verified`, `pending`, `expired`, `clawed back`), never color alone; the clawback card is announced politely, not assertively.
- Units are named (`42 carbon credits`, `4.2 t CO2e`, `80 acre-years`) and values are tabular.
- The expiry calendar has a list alternative and the ledger is a real table with headers.
- The verification count-up ends exactly on the issued number and can be skipped; reduced motion shows the final values with the badge stamped.
- Mode labels stay visible: `Guided Farm` on the card, `Manual · Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student knows field practices can be logged, that a soil test is a lab result, and has seen a pending versus paid amount.
- **Likely misconception:** credits are paid when they are earned. They are paid once - on sale or at expiry auto-settlement - so the ledger must show which path owns each credit.
- **First success:** enroll a field, collect the soil test and imagery, verify, and sell a small batch of carbon credits.
- **Teaching order:** enroll > gather evidence > verify > sell > read clawback and expiry on the ledger.
- **Safe practice:** the new-player programme has one simple evidence set and a manual sale, so nothing expires or claws back before the student can understand it.

## Usability risks

- **Getting paid twice or not at all** - prevention: one payment path per credit in the ledger plus an overlap banner; recovery: the banner names both paths and the credit in conflict.
- **Verifying on stale evidence** - prevention: the checklist shows source, date and freshness and marks stale items; recovery: `Collect` points at the field operation to file.
- **Being surprised by clawback** - prevention: permanence terms appear before enrollment and the alert shows amount, reason and due date; recovery: `Pay clawback` with the balance shown.
- **Expired credits silently disappearing** - prevention: the expiry list warns at 20 days; recovery: the ledger row remains with the amount lost and the reason.

## Emotional experience and pacing

- **Before:** idealism - farming well should pay twice.
- **During:** paperwork patience as evidence is checked, with a small triumph at verification.
- **After:** satisfaction at the sale, and a sharp, fair jolt if clawback lands.
- **Peak and ending:** verification issuing credits is the peak; the ledger row settling to paid - or clawed back - is the ending. Remove the feeling that a credit can be quietly double-paid.

## Juice and feedback moments

- **Verification issued** (level 3, first verification only): the credit counter ticks up while the program badge stamps `verified`; reduced motion: final count with badge; sound: soft page stamp, opt-in.
- **Evidence checklist** (level 1): each item flips from stale to fresh with its date; reduced motion: instant flip; sound: none.
- **Sale receipt** (level 2): the ledger row turns from pending to sold and cash posts, ending on the settled value; reduced motion: row state change only; sound: none.
- **Clawback alert** (level 2): the amber alert card appears with amount and due date; reduced motion: static card; sound: none.

## Open questions

- Do students understand "acre-years" and "lb CO2e" without a glossary moment?
- Should auto-settlement be opt-in per credit or per programme?
- Is a clawback too punishing for a first programme, or exactly the lesson permanence needs?

## Acceptance criteria

- [ ] A student can enroll a field, gather evidence, verify and sell credits without JSON or a tool name.
- [ ] Evidence gates are visible and stale evidence cannot verify silently.
- [ ] A credit is paid exactly once and the ledger shows which path paid it.
- [ ] Clawback debits cash and is explained with the reason and amount.
- [ ] Expired credits are retired visibly and do not pay.
- [ ] Pending value, paid value and NAV treatment are distinguishable.
- [ ] Stacking or duplicate claims are blocked with a reason.
- [ ] The programme board lists open catalog programmes, not only existing records.

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, program terms and registry fees are engine/catalog values.
- Evidence kinds and verification rules come from the environmental engine (`ecosystem-markets.ts:107-330`).
- Permanence breach detection and clawback multipliers are engine rules (`ecosystem-markets.ts:784-830`).
- Auto-settlement at expiry and record expiry are engine night-hook rules (`ecosystem-markets.ts:660-730`).
- How credit value enters NAV comes from scoring; the UI can only display what exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Ecosystem records are invisible where the player looks for them. They live in `state.ecosystemMarkets.records` and are walked as kind `record` (`records.ts:78-83,178-231`), while the Programs desk only accepts `/program|application|certif|lease|easement|policy|audit|chain/` (`programs-desk.tsx:29-30`), so the rich `ProgramRecordSections` never see a credit record.
  - The credit slice is a placeholder. `observe-views.ts:1359-1367` maps each record with `settlementQuoteCents: 0` and `evidenceLogged: 0` regardless of the real record, then `EngineSlice` collapses the array to `records N rows` (`market-depth.tsx:594-611`; `market-desk.tsx:731`), so no unit, status or value is ever visible.
  - Only one verb of the loop has a guided definition: `settle_ecosystem_credits` (`action-catalog.ts:866-870`); `enroll_ecosystem_market_season` (`programs.ts:1511`), `verify_ecosystem_credits` (`advanced-systems.ts:2052`) and `cancel_ecosystem_enrollment` (`programs.ts:1691`) appear only as generic specialist actions in the tool index (`action-catalog.ts:1262-1277`), each a raw schema form with no programme sheet or evidence checklist.
  - The two payment paths can pay different amounts. Manual settle pays the current program price times issued credits (`advanced-systems.ts:2165-2170`), while the night hook pays the quote recorded at verification when the record expires (`ecosystem-markets.ts:683-706`). No ledger row says which path owns a credit.
  - Clawback is severe but quiet: a permanence breach charges twice the amount paid (`ecosystem-markets.ts:784-810`), yet there is no dated alert, no due day and no pay action; the Programs desk only shows it if a program-kind record happens to carry the field (`programs-desk.tsx:106-152`).
  - Evidence freshness is not modeled in the UI: verification binds a claim to a field and logged actions (`advanced-systems.ts:2070-2100`), but the checklist is a list of key names (`program-plan.ts:184-191`), with no source, date or stale marker.
  - The programme list in the wizard is records, not the open catalog programmes (`program-application-wizard.tsx:52-59`; `programChoices` `program-plan.ts:94-110`), so a new student cannot discover an ecosystem programme from the board.
  - Expiry is a night hook with a notice (`ecosystem-markets.ts:660-730`), not a calendar; the record's `endsDay` is buried in a fields dump capped at 14 keys (`records.ts:125`).
  - No glossary entries for acre-year, CO2e, credit, permanence or clawback (`glossary.ts:18-427`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
