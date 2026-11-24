# Stage 1 — Orientation

The agent must see the horizon-sorted payable wall, NAV, profit levers and lender/credit state.

## Intended behavior

`lat.md/finance`, `lat.md/scoring` and `lat.md/tool-catalog#Money and risk` describe readable obligations, NAV and lender status.

## What works now (source-verified)

- `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers` remain reachable.
- **LM-2 FIXED:** `get_lender_status` (`src/farmbench/tools/registry/finance.ts:983-1104`) is state-derived — real NAV, covenant inputs, filed documents, borrowing base, review window, rating and rollover; caller overrides only under `whatIf` (`:1014-1047`).

## What is broken or missing now

- **LM-2 residual:** the v3 "zeros after filing" probe was not re-run; current state is source-verified.
- **LM-12:** `get_credit_status` (`finance.ts:954-971`) still returns a calculator result from caller defaults and ignores farm state.
- **LM-11:** no treasury levers in `get_profit_levers` or the four-item opportunity slice (`src/farmbench/engine/profit-opportunities.ts`, grep-verified).

## Exact fixes

1. Seed `get_credit_status` defaults from state and label overrides as `whatIf` (LM-12).
2. Add low-relevance `cash_flow_review`/`payable_wall` levers (LM-11).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
