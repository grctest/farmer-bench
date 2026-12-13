# Stage 5 - Settlement ticket

Trace `buildSettlementTicket` and `settledLotPriceCents`; is the haircut applied
to cash or receivables?

**Verdict: Functional, with a display-only ticket line.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Ticket builder | gross, certification premium, reputation delta, deductions (shrink, drying, grade, dockages, queue, freight), net floored at 0 | `src/farmbench/engine/elevator.ts:929-1043` |
| Ticket lines | `grade_discount` line only when the caller supplies a positive amount | `src/farmbench/engine/elevator.ts:953-968` |
| Elevator caller | builds the ticket from the raw quote and the realized price; reconciles net to posted cash | `src/farmbench/tools/registry/logistics.ts:1965-2005` |
| Reconciliation | rejects a variance | `src/farmbench/engine/elevator.ts:1203-1212`, `src/farmbench/tools/registry/logistics.ts:2000-2010` |
| Payable price | grade embedded before the ticket (`priceBeforeCertification`) | `src/farmbench/tools/registry/logistics.ts:1860-1900` |
| Cash vs receivable | elevator settlement posts cash (and receivables only where the channel books them) | `src/farmbench/tools/registry/logistics.ts:1930-1960` |
| Canonical comparison figure | `canonicalGradeHaircutCents` reported beside the ticket line | `src/farmbench/tools/registry/logistics.ts:1876-1896`, `:2101-2102` |

## Trace

The haircut is applied to the price *before* the ticket is built, so it lands
in cash (or the channel's receivable) through the payable price, not as a
second debit. The ticket line is a truthful restatement
(`ticketGross - shrink - paid*settled`), and the tool refuses to settle unless
the ticket net equals the cash actually posted. That reconciliation is the real
guard.

## What works

- The haircut reaches cash exactly once, and the ticket is checked against the
  ledger.

## What is broken

- Nothing posts the printed `grade_discount` line independently, and no check
  asserts it equals `canonicalGradeHaircutCents` (GG-1, Low).

## Fix

Assert equality (or emit a variance field) between the derived line and the
canonical figure before accepting the settlement.

## Evidence class

source-verified.
