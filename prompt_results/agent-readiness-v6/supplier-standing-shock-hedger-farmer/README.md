# Audit index — the supplier-standing shock-hedger farmer

Scope: agentic readiness of **one narrow production strategy** — manage input-supplier standing through rationing shocks, clear supplier holds, and substitute scarce inputs without inflating quantity or price. Out of scope: bulk buying (65), fuel logistics (82), farmer home life, succession, and unrelated tech trees.

All findings below are **source-verified** against the current `/workspace/farmer-bench/src/farmbench` tree and the current `lat.md/` design docs. No tests, no live model/provider, and no fixed-seed runtime dispatcher probe were run (operator forbids tests; static evidence only).

## Persona and evidence parameters

| Parameter | Value recorded for this audit | Status |
|---|---|---|
| Agent horizon | Full 365-crop-day season, 4 phases/day, 1,460 ticks | Declared; not stepped |
| Ruleset / difficulty | `standard` (dispatcher path uses `catalogSystemOptions(..., 'realism_v1', runConfig)`) | Source-verified |
| Opening scenario | Default `buildStartingState` opening farm, full catalog | Source-verified |
| Fixed seed | `audit-119-supplier-standing` (declared constant, **not executed**) | Declared; runtime not re-probed |
| Shock frequency | `runConfig.shockFrequencyMultiplier` = 1 on `standard` (`FALLBACK_SHOCK_MULTIPLIER.standard`) | Source-verified |
| Profitability claim | None. This audit verifies loop presence/reachability/consequence, not seed-specific or reference profitability | — |

## Evidence legend

- **source-verified** — derived by reading current source/docs in this session.
- **committed-artifact** — current committed data (catalog JSON, published constants) used as dated evidence; not runtime-reprobed.
- **runtime-probed** — not used; no dispatcher probe was authorized.
- **historical** — prior audit/report; none existed in the target folder (`(none)` on first read).

## Stage verdicts

| # | Stage | Verdict | Gates passed |
|---|---|---|---|
| 1 | Standing | **Fully functional** | Exposed, Reachable, Executed, Effective, Observable/recoverable, Settled/durable, Repeatable/economical |
| 2 | Shock | **Fully functional** | All seven |
| 3 | Hold | **Fully functional** (scope: blocks `supplier_credit` financing, not cash `order_input`) | All seven, with one documented scope clarification |
| 4 | Substitution | **Fully functional** (provisional quantity recovery; bounded at requested quantity) | All seven, with one Low observation |
| 5 | Expiry | **Fully functional** | All seven |

"Fully functional" means all applicable section-3 gates pass in current source. A helper/constant without a live caller was not credited as an implemented loop.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low / informational | 3 |
| **Total open items** | **3 (all Low; no open correctness defect)** |

No previously resolved item is re-reported as open (see `findings-and-fixes.md#Resolved-since-prior-audit`). The current source does not reproduce any of the originally reopened defects; the five-stage loop was re-derived from source rather than assumed defective.

## Files

- `01-standing.md` — Stage 1: persisted settlement-history standing.
- `02-shock.md` — Stage 2: rationing and price multiplier from active shock state.
- `03-hold.md` — Stage 3: supplier hold, enabling tool, clearance.
- `04-substitution.md` — Stage 4: substitute shortfall recovery, no inventory minting.
- `05-expiry.md` — Stage 5: shock expiry and durable standing/hold effects.
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit.
- `verification.md` — static verification trace of §4 symbols, evidence labels, and skipped-probe statement.
