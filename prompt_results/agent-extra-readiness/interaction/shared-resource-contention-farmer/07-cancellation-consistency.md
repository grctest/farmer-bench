# Stage 7 — Cancellation consistency

A cancelled booking must forfeit the same penalty regardless of enterprise.

## Intent (docs)

`lat.md/compliance-trade.md#Specialty contracts and identity preservation` — commitments and penalties enforced across enterprises.

## Source-verified

- Published rate: `CONTRACTOR_CANCELLATION_PCT = 0.25` (`engine/contractor-capacity.ts:102`); `cancellationPenaltyCents(rate, crewDays) = round(rate × crewDays × 0.25)` (`:439-451`), used in booking quotes at `:393`.
- Tool-level guard: `machinery.ts:2242-2257` rejects any caller-supplied `cancellationPct`/`cancellation_pct` other than exactly 0.25 with `VALIDATION_ERROR` for the term-booking path (`:1997` publishes the same value).
- `cancel_contractor_booking` (`machinery.ts:3056-3102`) re-derives the penalty from the scheduled item's `lockedCostCents` via `cancellationPenaltyFromCostCents` (`:3075-3076`; `contractor-capacity.ts:456-460`), refuses when cash is insufficient (`:3077-3082`), and settles through `coop-system.ts#settleBookingForfeiture:501-530`, which posts a balanced `contractor_expense` debit / `cash` credit (`:511-525`) and adjusts reputation once (`:528-530`). No enterprise input is consulted anywhere in this path.

## Verdict

**Functional.** One rate, derived from the locked cost, applied uniformly; the only cross-module concern is the duplicated literal in `coop-system.ts:481` (F3) and the unreachable standing hit on unaffordable cancellation (F2).
