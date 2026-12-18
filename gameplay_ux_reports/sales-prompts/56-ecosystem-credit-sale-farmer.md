# Ecosystem credit sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has real programmes, evidence rules, verification, expiry, two payment paths and a 2x permanence clawback, and a "Settle ecosystem credits" action plus a generic "Ecosystem credits" readout exist. But there is no programme board, enrolled-field card, evidence checklist, credit ledger with payment paths, expiry calendar or clawback alert, the sale form still asks for a required field plus a free-text record id it does not need, and the programme catalogue never reaches the player.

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
| Programme board with rate, term and open status | no | no | no | `programs.json` exists (`catalog/data/ecosystem-markets/programs.json`) but is only read server-side by tools (`advanced-systems.ts:318`); the client shows at most a raw `programId` chip on a record (`programs-desk.tsx:643-656`), never a programme's name, rate or term |
| Enroll a field with a picker | partial | partial | no | The wizard picks programmes from entity records (`program-application-wizard.tsx:54`, `program-plan.ts:97-113`) and ecosystem records match `PROGRAM_KIND` (`program-plan.ts:34`), so enrollment can start from an existing record; the programme catalogue and eligible-field list never reach it, and `enroll_ecosystem_market` is a specialist tool (`advanced-systems.ts:2043-2193`) |
| Evidence checklist with freshness | no | no | no | Evidence rules live engine-side (`ecosystem-markets.ts:237-260`, `353-393`); the UI shows nothing |
| Verify credits | no | partial | no | `verify_ecosystem_credits` specialist tool (`advanced-systems.ts:2195-2292`); no card shows status or reasons |
| Credit ledger with payment path | partial | partial | no | `sales.ecosystem` is a generic EngineSlice of raw keys (`market-desk.tsx:1359-1363`, `observe-views.ts:1803-1821`) |
| Sale form with named record and bounded quantity | no | partial | no | `eco-credits` requires `field_id` and an optional free-text `recordId` (`action-fields.ts:432-435`); the tool reads only `recordId` and settles the whole record (`advanced-systems.ts:2297-2353`) |
| Auto-settlement path shown | no | no | no | Night sweep pays verified records (`ecosystem-markets.ts:828-928`); no UI names which path owns a credit |
| Clawback alert | no | partial | no | `cancel_ecosystem_enrollment` posts the clawback as a fine plus payable (`programs.ts:1712-1838`); no alert card, no due date, no pay verb |
| Expiry calendar | no | no | no | Expiry is a status transition (`ecosystem-markets.ts:790-826`); no calendar or days-left list |
| NAV note | no | partial | no | `get_ecosystem_markets` returns `navCents` and `pendingClawbackCents` per record with totals (`advanced-systems.ts:325-345`); the Programs desk NAV section only covers generic records (`programs-desk.tsx:371-390`) |
| Pending versus paid styling | no | partial | no | Status is one raw field in the generic readout (`market-depth.tsx:1419-1470`) |
| AI cockpit credits view | no | no | partial | Decision trace exists only on the run detail page (`RunDetail.tsx:668`), not in the cockpit (`AIScreen.tsx:633-647`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No programme board: the catalogue's name, kind, practice, eligible crops, contract years, credit price, unit, registry fee and permanence years never reach the client, so a player cannot compare programmes before enrolling.
- The `sales.ecosystem` slice is `unknown` on the wire (`protocol.ts:1527`) and is projected with only `id`, `programId`, `status`, `creditsIssued` and `enablingTool` (`observe-views.ts:1803-1821`), dropping `settlementQuoteCents`, `evidenceLogged`, `contractYears`, `termYears`, `rejectionReason`, `measurementAdvisory`, `settledYearIndex` and `settledDay` (`ecosystem-markets.ts:21-37`).
- Ecosystem records do appear as generic entity records (`collectEntityRecords` walks the whole state, `records.ts:245-305`; `PROGRAM_KIND` matches "ecosystem", `program-plan.ts:34`), but they render as a raw id plus up to four scalar chips (`programs-desk.tsx:628-661`), with a "Copy id" button (`684-694`) and no credits, evidence, payment path or programme terms. The programme catalogue itself never reaches the client, so the wizard can only pick a record that already exists.
- The guided sale asks for a field but the engine settles by record id (`action-fields.ts:432-435` versus `advanced-systems.ts:2305`): a player who fills only the visible required field gets `UNKNOWN_RECORD`.
- `recordId` has no option list (`entity-options.ts` has no entry), so the player must type an internal record id - a direct violation of "no credit id; fields are picked from named lists".
- There is no quantity to sell and no pending value: the engine settles the whole record at the programme quote (`ecosystem-markets.ts:416-427`, `advanced-systems.ts:2351-2353`), and the UI never shows that quote before the call.
- No evidence surface: a stale soil test, missing imagery or unfiled operation is discoverable only by the engine's refusal, with reasons buried in result details (`ecosystem-markets.ts:353-393`).
- No payment-path attribution and no overlap guard, even though both the explicit tool and the Night sweep can pay a record (`ecosystem-markets.ts:400-408`, `828-928`).
- No expiry surface and no clawback alert: expiry flips a status silently, and the 2x permanence clawback (`ecosystem-markets.ts:953-993`) can only reach the player as a specialist tool receipt.
- The clawback model is immediate, not a due date: `cancel_ecosystem_enrollment` debits cash now, books the shortfall to payable and hits standing (`programs.ts:1764-1817`). The prompt's "pay in 10 days" alert does not match the engine.
- The `get_ecosystem_markets` readout publishes NAV and pending clawback with totals (`advanced-systems.ts:325-345`) but no desk presents it; the only way to see it is a read-only specialist action whose 40-key flattened receipt may cut later records (`preview-details.ts:4-7`).
- No empty state that teaches what an eligible practice is; the generic slice and the raw record list are the only ecosystem copy.

## Proposed UX

- **Ecosystem programmes card** on the Market board: programme name, kind icon, rate and unit per acre-year, contract term and open badge, followed by the player's enrolled fields and verified credits. It appears when a programme record or credit exists.
- **Programme detail sheet**: the practice required, eligible crops, registry fee per acre, credit price and unit, permanence years, and one primary verb `Enroll a field`. The field list is named with acreage; a field-year already claimed elsewhere stays visible, disabled, with "claimed in another program" written beneath it.
- **Enrolled-field card**: field and programme, practice, a three-row evidence checklist (current-year soil test, fresh imagery, filed operations) each with source, date, freshness word and `Collect`, the verification status with its reason, and credits earned. Verify stays disabled while any row is stale, with the stale row named.
- **Credit ledger**: one row per credit - programme, units with names ("42 tCO2e", "18 habitat-acre-years"), pending value, paid value, status as word plus icon, payment path ("manual sale" or "auto-settlement, day 214") and date. A pending row is visually and textually distinct from a paid one, and a "paid twice?" line appears only when the two paths overlap for one record.
- **Sale dialog**: the named credit record, the programme and buyer, a whole-number quantity bounded by the verified balance, the read-only unit price with "price comes from the programme", and expected cash updating live. Confirm ends in the receipt: seal, units sold, unit value, gross and net money lines, the ledger row's new status, then `Sell another` and `View ledger`.
- **Clawback card**: amber card in the Market desk and the journal - "Permanence breach on field 7: repay 2x the $1,200 paid. Cash is taken now, any shortfall goes to payable, and standing drops" - with `See the record` and the standing hit shown before confirming.
- **Expiry list**: credits by expiry date with days remaining and the amount at risk, as a list with a text summary; credits at 20 days get a warning row.
- **NAV line**: one sentence on the ledger - "Verified credits add $X to net worth; settled credits are cash, not NAV."
- **Empty state**: "No ecosystem programmes yet. Eligible practices pay per acre-year; enroll a field to start."
- Primary flow: Market board -> programmes card -> programme -> enroll a field -> evidence checklist -> verify -> ledger -> sell -> receipt -> clawback or expiry if it happens.

## Data and server needs

- Type `sales.ecosystem` in the app protocol (`protocol.ts:1527`) and project the record fields the engine already keeps: `settlementQuoteCents`, `evidenceLogged`, `contractYears`, `termYears`, `rejectionReason`, `measurementAdvisory`, `settledYearIndex`, `settledDay` (`ecosystem-markets.ts:21-37`).
- Project the programme catalogue (id, name, kind, practice, eligible crops, contract years, credit price and unit, registry fee, permanence years) into the context so the board can be honest about rate and term; it is loaded server-side through `context.catalog.ecosystemMarkets` (`advanced-systems.ts:318`).
- Add catalog definitions with curated fields for `enroll_ecosystem_market`, `verify_ecosystem_credits` and `cancel_ecosystem_enrollment`; the sale form needs a named record option list and a bounded quantity (or a clearly-labelled "settles the whole record").
- Surface per-record `navCents` and `pendingClawbackCents` (already in `advanced-systems.ts:325-345`) and a payment-path marker shared by both settlement paths.
- Project clawback as an alert with amount, reason, multiplier, cash paid, payable booked and the standing hit, and expiry as a dated row with amount at risk.

## Accessibility

- Status is a word plus icon (verified, pending, paid, expired, clawed back), never a colour alone.
- Units are always named: carbon credits, tCO2e, lb-N-reduced, acre-years, habitat-acre-years; values are tabular and right-aligned.
- The expiry list is text-first, with a summary line for each month.
- Keyboard: programme board -> enrollment form -> evidence checklist -> ledger row -> sale form -> Confirm; Escape closes the sale and returns focus to the row that opened it.
- At 360 px the ledger becomes stacked labelled rows and the expiry list stays one column with no horizontal overflow.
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
- **A clawback read as an arbitrary charge** - prevention: the card shows reason, multiplier, cash paid and payable booked before confirming; recovery: the ledger keeps the debit line and the standing hit.
- **Trying to enroll with no programme listed** - prevention: the board lists open programmes from the catalogue even with no records; recovery: the wizard falls back to a typed programme id only as a labelled last resort.

## Emotional experience and pacing

- **Before:** idealism - farming well should pay twice.
- **During:** paperwork patience while evidence is checked, with a small triumph at verification.
- **After:** satisfaction at the sale, and a sharp but fair jolt if clawback lands.
- **Peak and ending:** verification issuing credits is the peak; the ledger row settling to paid - or clawed back - is the ending. Remove the feeling that a credit can be quietly double-paid.

## Juice and feedback moments

- **Verification issued** (level 3): the credit counter ticks up while the programme badge stamps "verified"; reduced motion: final count and badge; sound: soft page stamp, opt-in.
- **Evidence row flips fresh** (level 1): the stale word changes to the date with a check icon; reduced motion: instant; sound: none.
- **Sale receipt** (level 2): the ledger row turns from pending to sold and cash posts; reduced motion: state change only; sound: none.
- **Clawback alert** (level 2): the amber card appears with the amount and the standing hit; reduced motion: static card; sound: none.

## Open questions

- Do students understand "acre-years" and "tCO2e" without a glossary moment, or should the board lead with dollars per acre-year?
- Should auto-settlement be opt-in per credit or per programme, given both paths can pay the same record?
- Is a 2x clawback too punishing for a first programme, or exactly the lesson permanence needs?

## Acceptance criteria

- [ ] A student can enroll a field, gather evidence, verify and sell credits without JSON.
- [ ] Evidence gates are visible and stale evidence cannot verify silently.
- [ ] A credit is paid exactly once and the ledger shows which path paid it.
- [ ] Clawback debits cash and explains the reason, multiplier and amount before it happens.
- [ ] Expired credits are retired visibly and do not pay.
- [ ] Pending, paid and NAV values are distinguishable, and a pending credit is never styled as paid.
- [ ] Duplicate or stacking claims are blocked with a reason.
- [ ] No programme or credit id appears on the board, ledger or receipt; records are picked from named lists.
- [ ] Units are always named, the sale quantity is bounded, and the price is engine-derived and read-only.
- [ ] The sale ends in an in-dialog receipt that reconciles to the ledger row, with "Sell another".
- [ ] The enrollment and sale flows are keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, programme terms and registry fees are catalog and engine values (`ecosystem-markets.ts:930-951`, `catalog/data/ecosystem-markets/programs.json`).
- Evidence kinds, verification rules and fresh-imagery checks come from the environmental engine (`ecosystem-markets.ts:237-260`, `353-393`, `verification.ts`).
- Permanence-breach detection and clawback multipliers are engine rules (`ecosystem-markets.ts:953-993`).
- How credit value enters NAV comes from scoring (`ecosystem-markets.ts:941-951`); the UI can only display what exists.
