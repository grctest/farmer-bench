# Stage 4 - Revenue

- Status: **works**, with a reporting inconsistency.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (1202-1329), `biogasSettlementOnceKey`, `src/farmbench/tools/registry/diversification.ts#settle_biogas_revenue`.

## What works

- Revenue is posted to cash: debit `cash`, credit `other_income` for `digester.annualRevenueCents`, behind `biogasSettlementOnceKey(digester, yearIndex)` and a `lastSettledYearIndex` stamp, so a year pays once and a replay is `ALREADY_SETTLED` (`:1215-1243`).
- The digestate coproduct is booked to `inventory` (debit) against `other_income` (credit), then a production-cost posting debits `fertilizer` and credits `cash` for the same value, plus a handling cost. `revenueCents` in the result is `annualRevenueCents - digestateCostCents`.

## What is broken

The actual cash delta of one settlement is `annualRevenue - digestateValue - digestateCost`, because the farm pays cash for the digestate value it just booked to inventory. The reported `revenueCents` omits the digestate value leg (`:1293`), so a caller reconciling cash against the reported revenue is off by `digestateValueCents` (2 c/kg). Also `annualRevenueCents` is the flat contract figure, not generation-linked.

## Fix

Report `cashDeltaCents` (or include the digestate value in the net) and make the digestate "production cost" a non-cash internal transfer if that is the intent.
