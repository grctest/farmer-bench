# Stage 2 — Obligation source

## Question

Tracing `upcomingObligationItems`, which obligations does it return inside its window, and which kinds can reach the agent's deadline view?

## Intended contract (docs)

`lat.md/finance.md#Obligations, tax, and bankruptcy` (line 35) says `get_upcoming_obligations` aggregates scheduled payables, term loans, premiums, lease rent, wages payable, and property-tax installments into a horizon-sorted payable wall through `upcomingObligationItems`, and the same items feed `Observation.cashFlow` every round. `lat.md/tools.md#Observations` (line 23–25) says the agent sees a 14-day payable/cash-runway view.

## What works

- `upcomingObligationItems(state, horizonDays = 30)` (`obligations-night.ts:55-58`) is a live, read-only producer. Its `push` (lines 63–76) accepts a bounded horizon, and it enumerates: wages payable (77–103), `PAYABLE_SCHEDULED_KINDS = contractor_booking | lease_payment | coop_capital_call` (46–50, 104–114), recorded `state.obligations` (115–130), term loans (131–143), crop insurance premiums (144–155), non-crop renewal premiums (156–180), fixed lease rent (181–202), property-tax installments (203–232), and mandatory-payment failures (233–244).
- `--seed 1` probe (`orient.ts`): day-1 `get_upcoming_obligations` returned `ok:true`, 1 item (`lease_rent`, $540 due day 1), `kinds:['lease_rent']`; `project_cash_flow` returned `obligations, cashOnHandCents, projectedBalanceCents, shortfallCents, critical, ledgerCashFlow`.
- Direct window calls `upcomingObligationItems(state, 3|30|60)` returned counts `1/1/1` and `kinds:['lease_rent']` — the horizon argument is honored (`horizonDays` echoed as 3/30/60).

## What is broken or missing for an AI agent

- **Overdue payables are silently dropped.** `push` rejects `ordinal < start` (line 74) even though callers pass `overdue=true` for recorded obligations (line 128), term loans (139–142), lease rent (198), property tax (217,229) and mandatory failures (242). The probe `overdue.ts` injected an overdue obligation (due day 1, viewed day 10) and an overdue scheduled item; result: `overdueCents: 0`, `ids: []`, `hasOvd1: false`, `hasOvds: false`. The documented `overdueCents` signal can never be non-zero for state-derived items, so the "high-severity finance alert when payables exceed cash" (`lat.md/finance.md:35`) has no source for already-overdue money. See F6.
- **Flex and crop-share lease rent is never returned** (line 184 `if (structure === 'flex' || structure === 'crop_share') continue;`), so those rent obligations are invisible to the payable wall even though `leaseRentNight` is documented to settle leases generally (`lat.md/finance-night.md#Tax and obligations:23`).
- `amountCents <= 0` items are dropped (line 72) — a zero-amount due date cannot be surfaced even when it carries a named action.

## Fix

Allow `ordinal < start` for items explicitly flagged overdue (`push` should keep them and set `overdue=true` rather than returning), so `overdueCents` and the finance alert become real. Include flex/crop-share rent installments when `payableLeaseInstallmentCents` yields a positive amount, and surface recorded zero-amount dues as named reminders. Add a seed-1 regression asserting an injected overdue obligation appears with `overdueCents > 0`.

## Evidence citations

`--seed 1` probes `orient.ts` (`upcoming_obligations_tool`, `upcomingObligationItems_windows`) and `overdue.ts` (`REPORT.overdueCents:0`, `ids:[]`); `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:55-264` (lines 46–50, 63–76, 72, 74, 181–202); `lat.md/finance.md#Obligations, tax, and bankruptcy:35`.
