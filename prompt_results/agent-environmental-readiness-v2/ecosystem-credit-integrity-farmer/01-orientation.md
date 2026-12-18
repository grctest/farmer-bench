# Stage 1 — Orientation

Question: does the agent see enrolled enterprises, credit balances, verification and NAV treatment?

## What works

- **source-verified** `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:307-350`)
  returns each persisted record with its status, credits, acres, contract/term fields and settlement
  markers (record spread at 323-324), plus per-record `navCents` (325-326) and
  `pendingClawbackCents` (327-330), and both totals (338-345).
- **source-verified** `get_nav_breakdown` publishes the `ecosystemCredits` bucket with its basis label
  (`src/farmbench/tools/registry/observability.ts:1399-1425`).
- **source-verified** `get_observation` carries an `ecosystem` sales slice
  (`src/farmbench/engine/observe-views.ts:1803-1821`), an `ecosystemCredits` count in the
  externalities block (2138-2151), and contract-end deadlines with an enabling tool
  (`src/farmbench/engine/observe-alerts.ts:1026-1043`).
- **source-verified** `regulatorStandingView` (`src/farmbench/engine/reputation.ts:492-515`) now
  publishes regulator score/band, filings, open violations and a next enabling tool, wired into the
  observation tail (`src/farmbench/engine/observe-views.ts:6055`).
- **source-verified** `get_land_enterprise_status` separately reports easement/hunting-lease
  enrollments (`src/farmbench/tools/registry/land-enterprises.ts:123-139`).

## Gaps

- Previous orientation gap still present: no per-record `nextAction`/`enablingTool`, and no
  `settledCents`/`pendingCents` split. `get_ecosystem_markets` publishes no enabling tool at all.
- New (N9): the observation slice declares `settlementQuoteCents` and `evidenceLogged`
  (`src/farmbench/engine/observe.ts:2409-2412`) but emits neither; `evidenceLogged` has no writer in
  `src/`. `enablingTool` is always `settle_ecosystem_credits` even for enrolled, rejected or settled
  records (`observe-views.ts:1812`), which will return `NOT_VERIFIED`/`ALREADY_SETTLED`.
- New (N9): `ecosystemEnrollmentTermYears` (`src/farmbench/engine/ecosystem-markets.ts:230-234`) has no
  production caller, so the effective term is not surfaced anywhere.
- New (N10): the `sell_ecosystem_credits` profit opportunity remains available after settlement
  (`src/farmbench/engine/profit-opportunities.ts:646-650`, `924-929`).
- New (F6): `pendingClawbackCents` is projected for settled records too, because it ignores the
  settlement marker (`ecosystem-markets.ts:1008-1019`).

## Fix

- `advanced-systems.ts#ecosystemTool`: add `nextAction`, `enablingTool`, `settledCents` and
  `pendingCents` per record, derived from status plus `ecosystemCreditsSettled` and the ledger once key.
- `observe-views.ts#buildSalesObservationSlices`: emit or delete `settlementQuoteCents`/`evidenceLogged`,
  and derive `enablingTool` from record status.
- `profit-opportunities.ts`: filter settled records out of `sell_ecosystem_credits`.

## Verdict

Orientation is sufficient to find the records and NAV treatment, but not to choose the next action
reliably. **Partial.**
