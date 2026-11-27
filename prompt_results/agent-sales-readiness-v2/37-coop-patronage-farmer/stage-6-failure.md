# Stage 6 — Failure

A recorded co-op failure must wipe equity and reduce NAV through a balanced loss posting, not just log a notice. Current source does clear both the ledger asset and state equity; the unpaid-check exposure input still has no producer.

## What works

- `writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:157-224`) is invoked by `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:97-98`) via `finance-system.ts:137`. It finds the current year's `coop_failure:<year>` application (`:163-169`), guards against a second write with `coop_failure_written:<year>` (`:170-171`), and computes the write-down from the **ledger** `coop_equity` balance (`:177-184`).
- The posting is balanced `losses` debit / `coop_equity` credit (`:185-204`), state equity is zeroed (`:220-224`) and a `COOP_FAILURE` notice reports both the write-down and the exposure (`:205-219`). Because scoring reads state equity through the 15% haircut pricer (`src/farmbench/engine/scoring.ts:146-147`), NAV drops with the write-down. [[lat.md/scoring#NAV and outcomes]]
- `record_coop_failure` (`src/farmbench/tools/registry/finance.ts:1473+`) is an exposed way to mark the failure; `get_coop_status` (observe.ts:1222+) reads the resulting equity state.

## What is broken or missing for an AI agent

- `coopFailureExposure` is called with `programsState.funds['coop_unpaid_check_<year>']` (`coop-system.ts:172-175`) but a grep across `src/` finds no writer for that key. The unpaid-check component of the loss notice is therefore always zero; the helper is effectively test/barrel-only outside this call.
- `coopFailureLossCents` (`coop-system.ts:27`) is a published helper with no production caller; the live path recomputes the loss from the ledger balance instead, so a planner using the helper can mis-size the loss.
- `record_coop_failure` requires only membership (`finance.ts:1473+`) and produces no distinct result code or enabling tool for the agent to recover; the operation is not gated on an actual insolvency signal.
- `statusNoticesNight` emits a fixed `COOP_STATUS` string with no state (`src/farmbench/engine/finance/compliance-night.ts:280-281`), so a nightly "status" notice cannot be used to detect the failure.

## How to fix

1. Populate `coop_unpaid_check_<year>` from real unpaid grain-check state or delete the exposure term and simplify the notice.
2. Route `coopFailureLossCents` into the write-down or remove it from the public barrel.
3. Make `COOP_STATUS` notices state-derived and gate `record_coop_failure` on a real failure signal with a documented result code. [[lat.md/tool-domains#Tool domains#Result codes]]

## Evidence

`coop-system.ts:27,157-224,172-175,177-204,220-224`; `lending-night.ts:97-98`; `finance-system.ts:137`; `scoring.ts:146-147`; `finance.ts (tools):1473+`; `compliance-night.ts:280-281`; grep: no `coop_unpaid_check` writer in `src/`. Source-verified; probe unavailable. [[lat.md/community-welfare#Community and welfare#Cooperatives]]
