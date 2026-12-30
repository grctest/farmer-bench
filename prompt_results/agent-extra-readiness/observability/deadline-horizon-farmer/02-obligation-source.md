# 02 — Obligation source

## Scope

Trace `upcomingObligationItems` to see which obligations it returns inside its
window, and whether that window is the 3-day observation window.

## What the docs promise

- `lat.md/finance.md#Obligations, tax, and bankruptcy` — `get_upcoming_obligations`
  aggregates scheduled payables, term loans, premiums, lease rent, wages payable
  and property-tax installments into a horizon-sorted payable wall through
  `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`;
  the same items feed `Observation.cashFlow` every round.

## What the code does (source-verified)

`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
(default `horizonDays = 30`, clamped `1..365`) returns one `UpcomingObligationItem`
per source:

| Source | Kind | Notes |
|---|---|---|
| `state.labour.wagesPayableCents` | `payroll` | `payroll-deadline` / `payroll-now` |
| `state.scheduled` (`PAYABLE_SCHEDULED_KINDS`) | `contractor_booking`, `lease_payment`, `coop_capital_call`, `crop_share_settlement` | other scheduled kinds excluded |
| `coop_call_payable:*` application markers | `coop_capital_call` | defaulted call always overdue |
| `state.obligations` | whatever `obligation.kind` is | **no runtime writer** (see below) |
| `state.finance.termLoans` | `term_loan` | balance due |
| `state.insurance.policies` | `insurance_premium` | only while `clock.day <= policy.premiumDueDay` |
| non-crop policy markers (`decodeNonCropPolicy`) | `insurance_premium` | renewal premium |
| `state.leases.agreements` (fixed only) | `lease_rent` | installments on days 1 and 215, current + next year |
| property tax accrual | `property_tax` | installments at days 31 and 214 |
| `state.finance.mandatoryPaymentFailure` | failure kind | overdue |

`upcomingObligationItems` applies `ordinal > start + horizon` as the upper bound
and keeps past-due rows only when `overdue` is true or the row is not settled
(lease rent checks the `settlement:lease-rent:<id>:<year>:<day>` ledger once-key
and the uncovered-obligation once-key).

### Consumer horizons (source-verified)

- `observe-views.ts` calls `upcomingObligationItems(state, 14)` for
  `Observation.cashFlow` (line 7848).
- `observe-alerts.ts#namedDeadlines` calls `upcomingObligationItems(state, 60)`
  but only keeps `kind === 'lease_rent'` (lines 1040–1048).
- `get_upcoming_obligations` defaults to `30` (tool handler in
  `tools/registry/finance.ts`, line ~1192) and accepts `1..365`.
- `state.obligations` has **no runtime writer** anywhere in `src/farmbench`
  (searched engine + tools; only `scenario.ts` initialises `obligations: []`).
  The type is at `src/farmbench/engine/state/finance-state.ts#ObligationState`
  and has no year field.

## Probe evidence (`--seed 1`)

`probes/probe-02-obligation-source.seed1.ts` (output
`probe-02-obligation-source.seed1.out`):

- Day-1 seed-1 state sources: `obligations: 0`, `scheduledCount: 0`,
  `termLoans: 0`, `policies: 0`, `wagesPayableCents: 0`, one lease
  (`home_place_40`, installments `[54000, 54000]`, notice/renewal day 185).
- `get_upcoming_obligations(horizonDays: 1)` → 1 item: `lease_rent` due day 1,
  54,000 c.
- `get_upcoming_obligations()` (default 30) → same 1 item; total 54,000 c.
- `get_upcoming_obligations(horizonDays: 365)` → 3 `lease_rent` items
  (0-1, 0-215, 1-1); total 162,000 c.

## Verdict

**Pass with a dead seam.** `upcomingObligationItems` is live and consistent with
the tool default and the 14-day cash-flow view. Two caveats:

1. `state.obligations` is an unpopulated seam in the shipped season, so the
   "recorded obligations" row type in the description is inert (see F10).
2. `namedDeadlines` only promotes `lease_rent` from the payable wall to the
   60-day deadline view; every other payable kind only appears in
   `get_upcoming_obligations` or the 14-day cash-flow summary, not on the
   observation deadline wall until the 3-day short window (documented behaviour,
   but an agent must know to call the tool).

