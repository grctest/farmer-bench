# Ecosystem credit sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Ecosystem enrolment, verification, settlement and cancellation exist as tools, but there is no programme board, evidence checklist, credit ledger, clawback alert or expiry calendar.

## What the prompt asks for

- Environmental practice paying visibly: enroll, evidence, verify, sell.
- Credits shown as units with a programme, a rate and a value.
- Evidence kept honest: soil test or fresh imagery required, with the gate naming which.
- Clawback and expiry as real risks with dates and amounts.
- The two payment paths reconciled so a credit is paid once.
- Status that distinguishes pending, verified, sold, expired and clawed back.
- NAV treatment explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme board with practice and rate | partial | partial | no | `get_ecosystem_markets` and `enroll_ecosystem_market` are specialist/raw tools; text in the inbox |
| Enrollment card with evidence checklist | no | no | no | `verify_ecosystem_credits` accepts evidence fields, but no checklist is rendered |
| Credit ledger with status and payment path | no | partial | no | Read tool text only; `sales.ecosystem` records exist but are unrendered |
| Clawback alert with amount and due date | no | partial | no | `cancel_ecosystem_enrollment` posts the clawback; no alert card |
| Expiry calendar | no | no | no | Not projected |
| NAV note | partial | partial | no | NAV badge only; no ecosystem line |
| Double-payment guard message | no | no | no | Engine-side only |

## Gaps

- No programme surface: carbon, water-quality, biodiversity and nitrogen programmes are read as prose.
- Evidence requirements and freshness are not visible before verification; a stale soil test fails only at verification.
- No credit ledger distinguishing pending, verified, sold, expired and clawed back, and no indication of which path paid.
- No clawback alert with amount, reason and due date; the player discovers it when canceling.
- No expiry calendar or days remaining.
- Stacking and duplicate-claim conflicts are error codes, not explained states.
- NAV treatment is one number with no line explaining whether credit value is included.

## Proposed UX

- **Guided Farm, Market board > Ecosystem programmes.** Programme cards for carbon, water quality, biodiversity and nitrogen with rate per acre-year, term and open status.
- **Enrollment card.** Field, programme, practice, evidence checklist (current-year soil test, fresh imagery, filed operations), verification status and credits earned. Each evidence row shows source, date, freshness and a `Collect` action; stale rows are marked.
- **Credit ledger.** Rows with programme, units, value, status chip, payment path and date. A `paid twice?` guard message appears if manual and automatic paths overlap.
- **Clawback alert.** `A permanence breach was found on field 7. You must repay 2x the $1,200 paid. Due in 10 days.` with a `Pay clawback` action.
- **Expiry calendar.** A list of credits by expiry date with days remaining.
- **NAV note.** A line stating whether credit value is in net worth and where.
- **Empty state.** `No ecosystem programmes enrolled. Eligible practices pay per acre-year.`

Primary flow: programme board -> enroll -> evidence checklist -> verify -> ledger -> sell or auto-settle -> clawback/expiry watch.

## Data and server needs

- Render `sales.ecosystem` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) with record id, programme, status and credits issued; extend it with value, payment path and expiry. Add a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Return `get_ecosystem_markets` as structured data: programmes, enrollment records, evidence requirements, credits, values, expiry and NAV.
- Add evidence checklist items with source, date and freshness to the ecosystem projection.
- Add clawback records (reason, amount, due day) and expiry days to the projection.
- Extend `TurnResultView` with receipts for verification and settlement, or persist them in the inbox.

## Accessibility

- Keyboard path from the programme board to enrollment, evidence and sale.
- Status uses text plus icon (verified, pending, expired, clawed back).
- Units are named (carbon credits, lb CO2e, acre-years) and values are tabular.
- The expiry calendar has a list alternative.
- Reduced motion removes the leaf animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A field can be enrolled, evidenced, verified and sold without a tool name.
- [ ] Evidence gates are visible and stale evidence cannot verify silently.
- [ ] A credit is paid exactly once, and the ledger shows which path paid it.
- [ ] Clawback debits cash and is explained with reason and amount.
- [ ] Expired credits are retired visibly and do not pay.
- [ ] Pending value, paid value and NAV treatment are distinguishable.

## Core dependencies (out of scope)

- Credit rates, uncertainty reductions, programme terms and registry fees are engine/catalog values.
- Evidence kinds and verification rules come from the environmental engine.
- Permanence breach detection and clawback multipliers are engine rules.
- How credit value enters NAV comes from scoring; the UI can only display what exists.
