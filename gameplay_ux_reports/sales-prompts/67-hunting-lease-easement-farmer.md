# Hunting leases and conservation easements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/67-hunting-lease-easement-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `enroll_land_enterprise`, `honour_land_enterprise_duty`, `terminate_land_enterprise` and `get_land_enterprise_status` exist, but there is no offer comparison, field commitment overlay, duty calendar or ledger view.

## What the prompt asks for

- Two offer cards side by side (hunting lease and conservation easement) with annual payment, per-acre rate, term, duties and a "versus crops" estimate.
- A field commitment overlay: committed fields tinted on the farm map and greyed out in the crop planner with a tooltip explaining why.
- An enterprise detail screen: status, band, start/end days, acres, payment schedule, duty checklist and Terminate.
- A duty calendar with day-90 and day-120 markers, the required action and a countdown.
- A ledger view with the two named accounts, each payment and a running total.
- Early termination with the exact clawback shown before confirmation.
- Warnings when enrolling the farm's best ground, and a recovery action for a missed duty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See both band offers | no | no | no | Bands exist in `src/farmbench/engine/land-enterprises.ts:64`; no projection |
| Enroll a field | partial | partial | no | `enroll_land_enterprise` via "More tools"; generic form |
| Committed-field overlay | no | no | no | `farm-board.tsx` renders fields only; no commitment state |
| Duty checklist and calendar | partial | partial | no | `honour_land_enterprise_duty`; deadlines appear as a flat list (`journal-panel.tsx:261`) |
| Payment schedule and ledger | no | no | no | No ledger/account projection in `TurnContext` |
| Terminate with clawback preview | partial | partial | no | `terminate_land_enterprise`; no preview panel |
| Missed-duty recovery | partial | partial | no | Alert text only; action hidden in "More tools" |

## Gaps

- `action-catalog.ts` has no land-enterprise verb; enrol/duty/terminate are buried in the alphabetical "More tools" index with no distinction between them.
- `TurnContext` (`protocol.ts:647`) has no enterprise list, band offers, payment schedule, duty dates or clawback amount.
- `farm-board.tsx` cannot show committed acres, and the plant action does not explain why a field is unavailable.
- `RecordsDialog` lists ids only; there is no ledger view with named accounts and running totals.
- The clawback is only discovered after calling terminate; nothing warns first.

## Proposed UX

- **Land Enterprises card** on the farmstead: enrolled acres, next payment, next duty and a "Compare offers" button.
- **Offer comparison**: two cards side by side with annual payment, per-acre rate, term, duties and a "versus crops" estimate; the better net is explained in one sentence, not just highlighted.
- **Field commitment overlay**: committed fields get a hatch pattern plus a "Hunting lease" label on the farm board; the plant form greys them with a tooltip and a "View enterprise" link.
- **Enterprise detail**: status, band, days, acres, a payment schedule table, a duty checklist with countdowns and a Terminate button.
- **Terminate dialog**: exact clawback, remaining duties and a confirmation; cancel is the default focus.
- **Ledger tab**: named accounts with each payment and a running total.
- **Primary flow**: card -> compare -> pick a field -> preview payment/acres/duties -> enroll -> duty reminders -> complete duty -> renew or terminate with preview.

## Data and server needs

- Add `LandEnterpriseOfferView`: `bandId`, `label`, `annualPaymentCents`, `perAcreRateCents`, `termDays`, `duties`, `versusCropEstimateCents`.
- Add `LandEnterpriseView`: `enterpriseId`, `fieldId`, `band`, `status`, `startDay`, `endDay`, `acres`, `payments` (day, amount, account), `duties` (kind, dueDay, done), `clawbackIfTerminatedCents`.
- Add `LedgerAccountView`: `account`, `entries` (day, amount, memo), `runningTotalCents`.
- Return a terminate `PreviewResult.details` with `clawbackCents` and `fieldReturned`; the tool is in the operations domain, so dry-run preview can work.
- Project `get_land_enterprise_status` into the context rather than inbox text; keep writes on the turn route.

## Accessibility

- Keyboard path: Land Enterprises card -> offer -> enroll dialog -> confirm.
- The map overlay uses hatch plus label in addition to tint; dates are written out with day numbers and season names.
- Payment tables have headers, row sums and a text summary; reduced motion disables the field-tint transition.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Committed acres are visibly removed from the crop planner and the map explains why.
- [ ] Payment amounts and duty dates are visible before enrolling.
- [ ] Duties appear in the calendar and inbox before they are due.
- [ ] Early termination shows the exact clawback before confirmation.
- [ ] Payments appear in the ledger under the named accounts and are not duplicated.

## Core dependencies (out of scope)

- Published per-acre bands and the clawback rate are engine calibration.
- Duty requirements and their day-90/day-120 timing are engine rules.
- Ledger account names and posting behaviour are engine truth.
- How committed acres block crop development is an engine rule; the UI only reflects it.
