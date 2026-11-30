# Stage 1 — Orientation — tax-aware farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown` | `tools/registry/finance.ts`, `finance-tax.ts`, `observe.ts`, `*` | `engine/tax.ts#stateDerivedTaxPosition/#taxElectionState:104`, `engine/calibrated-finance.ts#CALIBRATED_TAX` | measured income, basis, §179/bonus/MACRS outputs, prepayments, property-tax installments, filing state; readouts and alerts share the same state-derived position | source-verified |

## Complete trace

Readouts use persisted basis, not caller labels. The election what-if inputs are non-mutating (TAX-01).

## Findings touching this stage

- **TAX-01 (High) — caller election keys are validated then ignored.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
