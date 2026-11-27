# Stage 1: Orientation — liquidity-manager-farmer

## Stage verdict

Partially functional (reads source-verified; runtime not re-probed)

## Scope

Payable wall, holding NAV, debt, cash, rating, borrowing base, covenants, enabling tools and NAV-basis exposure each round.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_upcoming_obligations`, `get_nav_breakdown`, `get_financial_report`, `get_credit_status`, `get_lender_status`, `get_profit_levers` — each one registered `*` read | source-verified |
| Provider schema / fallback / aliases | Reads take only `horizonDays`/`limit` style keys; finance falls back via `fallbackArgKeysFor`; `get_credit_status` labels caller values as `whatIf` | source-verified |
| Dispatcher validation | Dispatcher phase filter and `hasValidArgShape` apply; read-only tools survive reflection and Night | source-verified |
| Handler | `finance.ts#get_upcoming_obligations` → `upcomingObligationItems`; `observability.ts#get_nav_breakdown` → `computeDetailedNav`; `finance.ts#get_credit_status` → `creditDecision` what-if | source-verified |
| Engine mutation | No state mutation on reads (all `readOnly:true` or `get_`); `creditDecision` is computed from recorded rating/filings | source-verified |
| Scheduler / Night caller | None for the reads; the payable wall is the same item set the Night obligation sweeps settle | source-verified |
| Persisted state / invariants | Reads consume `state.finance`, `state.scheduled`, `state.obligations`, `programsState.applications/funds`, `computeNav` | source-verified |
| Observation / alert | `buildObservation` publishes `Observation.cashFlow` from `upcomingObligationItems` and `finance.navCents` (holding/bankrupt basis) | source-verified |
| Ledger / NAV / scoring | No posting on reads; `get_nav_breakdown` returns `computeDetailedNav` totals and reconciling components (holding only) | source-verified |

## Positive path

An agent reads the 30-day payable wall, cash, debt, rating, lender package status and a reconciled NAV breakdown before spending.

## Negative / guard path

In Night/reflection only read tools remain; `get_credit_status` explicitly refuses to treat caller rating/amount as live values (they are `whatIf` only). No forced-liquidation basis is exposed by any tool.

## Exact source citations

- src/farmbench/tools/registry/finance.ts#get_upcoming_obligations#get_credit_status#get_lender_status#get_profit_levers
- src/farmbench/tools/registry/observability.ts#get_nav_breakdown
- src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems
- src/farmbench/engine/scoring.ts#computeDetailedNav

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-34-5 (Medium)** — Forced-liquidation basis is absent from the public read surface.
