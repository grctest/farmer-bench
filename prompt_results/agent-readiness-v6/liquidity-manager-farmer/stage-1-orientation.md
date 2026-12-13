# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Exposes |
|---|---|---|---|
| `get_upcoming_obligations` | `*` | `src/farmbench/tools/registry/finance.ts:1010` | payable wall over an N-day horizon, named deadlines, FSA windows, coop exposure (`finance.ts:1016-1075`) |
| `get_nav_breakdown` | `*` | `src/farmbench/tools/registry/observability.ts:1452` | holding and forced-liquidation NAV bases, components, reconciliation, per-zone/lot/head lines (`observability.ts:1470-1520`) |
| `get_financial_report` | `*` | `src/farmbench/tools/registry/observe.ts:634` | ledger P&L by trailing days, day range or YTD, by category |
| `get_credit_status` | `*` | `finance.ts:1141` | rating, borrowing base, line limits, pending disbursements, term loans, standing, next application day (`finance.ts:1231-1370`) |
| `get_lender_status` | `*` | `finance.ts:1379` | borrowing base, covenants, package, rollover, standing band, recorded vs hypothetical (`finance.ts:1500-1630`) |
| `get_profit_levers` | `*` | `src/farmbench/tools/registry/profit-levers.ts:21` | relevant levers with prerequisites |

## Every-round exposure

- The payable wall is available every phase (`*`).
- Both NAV bases are exposed every round: `holding` and `forced` sections are
  always present in `get_nav_breakdown` (`observability.ts:1487-1490`).
- Debt, cash, rating, borrowing base and covenants are exposed by the two
  credit readouts, with `recorded` vs `hypothetical` blocks in
  `get_lender_status` (`finance.ts:1553-1610`).
- Enabling tools are named (`request_credit`, `get_lender_status`,
  `file_lender_package`, `build_structure`, ...).

## Stage verdict

**Fully functional (source-verified).** Every orientation read the persona
needs is registered, phase-free, and state-derived.
