# Ecosystem credit sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - real programmes, evidence rules, clawback, expiry and two payment paths exist in the engine, and the Programs desk shows records, financials and a timeline, but there is no programme board, evidence checklist, credit ledger with payment paths or expiry calendar, and the credit-sale form asks for a free-text record id.

## What the prompt asks for

- An "Ecosystem programmes" card on the Market board with open programmes and eligible fields.
- An enrolled-field card: field, programme, practice, evidence checklist, verification status and credits earned.
- An evidence checklist where each item shows source, date and freshness, with stale items marked in text and a Collect action.
- A credit ledger: programme, units, value, status (pending, verified, sold, expired, clawed back), payment path and date, plus a "paid twice?" guard.
- A clawback alert with amount, reason, multiplier and due date, and a pay action.
- An expiry calendar with days remaining and a list alternative.
- A NAV note explaining whether credit value is in net worth and where.
- A sale form: whole-number quantity bounded by the verified balance, programme and buyer on the card, pending value and expected cash live, price read-only engine truth.
- An enrollment form with an eligible-field picker and a disabled "claimed in another program" row.
- Warnings for stale evidence, expiring credits and credits already scheduled for auto-settlement.
- An in-dialog sale receipt reconciling to the ledger row, with "Sell another" and "View ledger".
- Guided Farm card, Manual Market > Ecosystem credits, and an AI cockpit credits view.
- Keyboard-complete, axe-clean, 360 px no-overflow, units always named, status as text plus icon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme board with rate, term and open status | no | no | no | The catalogue exists (`src/farmbench/catalog/data/ecosystem-markets/programs.json`) but is only read server-side by tools (`advanced-systems.ts:303`); no card renders programmes |
| Enroll a field with a picker | partial | partial | no | Generic wizard (`program-application-wizard.tsx:52-86`) opens a program action; `enroll_ecosystem_market` exists (`advanced-systems.ts:1994-2100`) but has no catalog entry |
| Evidence checklist with freshness | no | no | no | Evidence rules are engine-side (`ecosystem-markets.ts:78-96`, `345`); the UI shows raw record fields only (`programs-desk.tsx:690-700`) |
| Verify credits | no | partial | no | `verify_ecosystem_credits` is a tool; no card shows verification status or reasons |
| Credit ledger with payment path | partial | partial | no | `sales.ecosystem` renders as a generic EngineSlice of raw keys (`market-desk.tsx:1070-1073`, `market-depth.tsx:1012-1083`) |
| Sale form with named record and bounded quantity | no | partial | no | `eco-credits` requires `field_id` and an optional free-text `recordId` (`action-fields.ts:420`); the tool settles one record by id, with no quantity (`advanced-systems.ts:2217-2248`) |
| Auto-settlement path shown | no | no | no | Night auto-settlement runs in the engine (`ecosystem-markets.ts:719-793`); no UI names which path owns a credit |
| Clawback alert | partial | partial | no | Financial rows can show a clawback (programs-desk.tsx:120-135, `program-plan.ts:256-283`); no alert card with reason, multiplier and due date |
| Expiry calendar | no | no | no | Expiry is a status transition in the engine (`ecosystem-markets.ts:695-716`); no calendar or days-left list |
| NAV note | partial | partial | no | `navDelta` section (`programs-desk.tsx:439-446`, `program-plan.ts:564`) |
| Pending versus paid styling | no | partial | no | Status is a raw field in the record list (`programs-desk.tsx:640-660`) |
| AI cockpit credits view | no | no | no | The cockpit shows a job log and timeline only (`AIScreen.tsx:790-880`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No programme board: the catalogue's name, kind, practice, eligible crops, contract years, credit price, unit, registry fee and permanence years never reach the client, so a player cannot compare programmes before enrolling.
- The `sales.ecosystem` slice is `unknown` on the wire (`protocol.ts:1451`) and is projected with only `id`, `programId`, `status`, `creditsIssued` and `enablingTool` (`observe-views.ts:1790-1805`), dropping the declared `settlementQuoteCents`, `evidenceLogged`, `contractYears`, `termYears`, `rejectionReason`, `measurementAdvisory` and settlement markers (`ecosystem-markets.ts:18-31`).
- The guided sale asks for a field but the engine settles by record id (`action-fields.ts:420` versus `advanced-systems.ts:2217`): a player who fills only the visible required field gets `UNKNOWN_RECORD`.
- `recordId` has no option list in `entity-options.ts`, so the player must know and type an internal record id - a direct violation of the prompt's "no credit id... fields are picked from named lists".
- There is no quantity to sell and no pending value: the engine settles the whole record at the programme quote (`ecosystem-markets.ts:380-391`), and the UI never shows that quote before the call.
- No evidence surface: a stale soil test, missing imagery or unfiled operation is only discoverable by the engine's refusal, with reasons buried in result details.
- No payment-path attribution and no overlap guard, even though both the explicit tool and Night auto-settlement can pay a record (`ecosystem-markets.ts:719-793`, `398-410`).
- No expiry surface: an expired record's status changes with no countdown and no amount lost.
- Clawback has no dedicated alert: a permanence breach is a 2× repayment (`ecosystem-markets.ts:851`) that can reach the player only as a field row or deadline.
- The `get_ecosystem_markets` readout publishes per-record `navCents` and `pendingClawbackCents` with totals (`advanced-systems.ts:304-330`) but no desk presents it.
- No empty state that teaches what an eligible practice is; ProgramsDesk's empty text is "No program records match" (`programs-desk.tsx:612-618`).

## Proposed UX

- **Ecosystem programmes card** on the Market board (one card in the existing Market desk, not a new tab): the programme name, kind icon, rate and unit per acre-year, contract term and open badge, followed by the player's enrolled fields and verified credits. It appears only when a programme record or credit exists.
- **Programme detail sheet**: the practice required, eligible crops, registry fee per acre, credit price and unit, permanence years, and one primary verb `Enroll a field`. The field list is named with acreage; a field-year already claimed elsewhere stays visible, disabled, with "claimed in another program" written beneath it.
- **Enrolled-field card**: field and programme, practice, a three-row evidence checklist (current-year soil test, fresh imagery, filed operations) each with source, date, freshness word and `Collect`, the verification status with its reason, and credits earned. Verify stays disabled while any row is stale, with the stale row named.
- **Credit ledger**: one row per credit - programme, units with names ("42 tCO2e", "18 habitat-acre-years"), pending value, paid value, status as word plus icon, payment path ("manual sale" or "auto-settlement, day 214") and date. A pending row is visually and textually distinct from a paid one, and a "paid twice?" line appears only when the two paths overlap for one record.
- **Sale dialog**: lot-style row with the named credit record, the programme and buyer, a whole-number quantity bounded by the verified balance, the read-only unit price with "price comes from the programme", expected cash and pending value updating live. Confirm ends in the receipt: seal, units sold, unit value, gross and net money lines, the ledger row's new status, then `Sell another` and `View ledger`.
- **Clawback alert card**: amber card in the Market desk and the journal - "Permanence breach on field 7: repay 2× the $1,200 paid, $2,400 due in 10 days" - with `Pay clawback` showing the balance after.
- **Expiry calendar**: a compact month list of credits by expiry date with days remaining and the amount at risk, plus a text list alternative; credits at 20 days get a warning row.
- **NAV line**: one sentence on the ledger - "Verified credits add $X to net worth; settled credits are cash, not NAV."
- **Empty state**: "No ecosystem programmes yet. Eligible practices pay per acre-year; enroll a field to start."
- Primary flow: Market board -> programmes card -> programme -> enroll a field -> evidence checklist -> verify -> ledger -> sell -> receipt -> clawback or expiry if it happens.

## Data and server needs

- Type `sales.ecosystem` in the app protocol (`protocol.ts:1451`) and project the record fields the engine already keeps: `settlementQuoteCents`, `evidenceLogged`, `contractYears`, `termYears`, `rejectionReason`, `measurementAdvisory`, `settledYearIndex`, `settledDay` (`ecosystem-markets.ts:18-31`).
- Project the programme catalogue (id, name, kind, practice, eligible crops, contract years, credit price and unit, registry fee, permanence years) into the context so the board can be honest about rate and term; it is loaded server-side at `catalog/ecosystem-markets.ts:60-80`.
- Add catalog definitions with curated fields for `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` and the read-only `get_ecosystem_markets`; the sale form needs a named record option list and a bounded quantity (or a clearly-labelled "settles the whole record").
- Surface per-record `navCents` and `pendingClawbackCents` (already in `advanced-systems.ts:304-330`) and a payment-path marker shared by both settlement paths.
- Project clawback as an alert or deadline with amount, reason, multiplier and due day, and expiry as a dated row with amount at risk.

## Accessibility

- Status is a word plus icon (verified, pending, paid, expired, clawed back), never a colour alone.
- Units are always named: carbon credits, lb CO2e, acre-years, habitat-acre-years; values are tabular and right-aligned.
- The expiry calendar has a list alternative and a text summary.
- Keyboard: programme board -> enrollment form -> evidence checklist -> ledger row -> sale form -> Confirm; Escape closes the sale and returns focus to the row that opened it.
- At 360 px the ledger becomes stacked labelled rows and the calendar falls back to its list with no horizontal overflow.
- Reduced motion removes the leaf/stamp animation and keeps the final counts and badge.

## Player mental model and learnability

- **Prerequisites:** the student knows practices can be logged on a field, that a soil test is a lab result, and has seen a pending versus paid amount.
- **Likely misconception:** credits pay when earned. They pay once - at sale or at auto-settlement - so the ledger must show which path owns each credit.
- **First success:** enroll one field, collect the soil test and imagery, verify and sell a small batch, then see the ledger row turn paid.
- **Teaching order:** see the programme terms, enroll, gather evidence, verify, sell, then read clawback and expiry on the ledger.
- **Safe practice:** the first programme has one evidence set and a manual sale, so nothing expires or claws back before the student has seen a clean payment.

## Usability risks

- **Selling without knowing which record was chosen** - prevention: the record is a named picker with programme, field and verified units; recovery: the refusal names the record and reopens the picker.
- **Verifying on stale evidence** - prevention: the checklist shows each source, date and freshness, and Verify is disabled with the stale item named; recovery: `Collect` points at the field operation to file.
- **Being paid twice or not at all (trust risk)** - prevention: one payment path per credit and a "paid twice?" guard; recovery: the overlap message names both paths and the credit in conflict.
- **A pending credit read as paid** - prevention: status word plus icon and a different value treatment; recovery: the row names the path and date that will settle it.
- **A clawback read as an arbitrary charge** - prevention: the alert shows reason, multiplier and due date before any debit; recovery: `Pay clawback` shows the balance after and the ledger keeps the debit line.

## Emotional experience and pacing

- **Before:** idealism - farming well should pay twice.
- **During:** paperwork patience while evidence is checked, with a small triumph at verification.
- **After:** satisfaction at the sale, and a sharp but fair jolt if clawback lands.
- **Peak and ending:** verification issuing credits is the peak; the ledger row settling to paid - or clawed back - is the ending. Remove the feeling that a credit can be quietly double-paid.

## Juice and feedback moments

- **Verification issued** (level 3): the credit counter ticks up while the programme badge stamps "verified"; reduced motion: final count and badge; sound: soft page stamp, opt-in.
- **Evidence row flips fresh** (level 1): the stale word changes to the date with a check icon; reduced motion: instant; sound: none.
- **Sale receipt** (level 2): the ledger row turns from pending to sold and cash posts; reduced motion: state change only; sound: none.
- **Clawback alert** (level 2): the amber card appears with the amount and due date; reduced motion: static card; sound: none.

## Open questions

- Do students understand "acre-years" and "tCO2e" without a glossary moment, or should the board lead with dollars per acre-year?
- Should auto-settlement be opt-in per credit or per programme, given both paths can pay the same record?
- Is a 2× clawback too punishing for a first programme, or exactly the lesson permanence needs?

## Acceptance criteria

- [ ] A student can enroll a field, gather evidence, verify and sell credits without JSON.
- [ ] Evidence gates are visible and stale evidence cannot verify silently.
- [ ] A credit is paid exactly once and the ledger shows which path paid it.
- [ ] Clawback debits cash and explains the reason, multiplier and amount.
- [ ] Expired credits are retired visibly and do not pay.
- [ ] Pending, paid and NAV values are distinguishable, and a pending credit is never styled as paid.
- [ ] Duplicate or stacking claims are blocked with a reason.
- [ ] No programme or credit id appears on the board, ledger or receipt; records are picked from named lists.
- [ ] Units are always named, the sale quantity is bounded, and the price is engine-derived and read-only.
- [ ] The sale ends in an in-dialog receipt that reconciles to the ledger row, with "Sell another".
- [ ] The enrollment and sale flows are keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, programme terms and registry fees are catalog and engine values (`ecosystem-markets.ts:37-46`, `programs.json`).
- Evidence kinds, verification rules and fresh-imagery checks come from the environmental engine (`ecosystem-markets.ts:78-96`, `345`, `verification.ts`).
- Permanence-breach detection and clawback multipliers are engine rules (`ecosystem-markets.ts:657-675`, `832-870`).
- How credit value enters NAV comes from scoring (`scoring.ts:319`); the UI can only display what exists.
