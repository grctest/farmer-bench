# Liquidity-manager farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Obligation/projection reads, operating-line/term/emergency borrowing, servicing, covenants/collateral, Night order and reports are source-supported with live ledger/NAV postings. Residual: two read-only what-if surfaces can display caller-fabricated underwriting (V34-01/V34-02, Medium) and `project_cash_flow` remains payables-only despite strong disclosure (V34-03, Low).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day treasury-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 34 §3: orientation, projection, borrowing, servicing, covenants, alerts, solvency. Production depth, marketing strategy and land expansion are excluded except where a cash decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Projection | Partially functional | [stage-2-projection.md](stage-2-projection.md) |
| 3 | Borrowing | Fully functional by source | [stage-3-borrowing.md](stage-3-borrowing.md) |
| 4 | Servicing | Fully functional by source | [stage-4-servicing.md](stage-4-servicing.md) |
| 5 | Covenants | Partially functional | [stage-5-covenants.md](stage-5-covenants.md) |
| 6 | Alerts | Fully functional by source | [stage-6-alerts.md](stage-6-alerts.md) |
| 7 | Solvency | Not verifiable | [stage-7-solvency.md](stage-7-solvency.md) |

## Top open issues

1. **V34-01 (Medium)** — `get_credit_status` what-if path accepts caller `cashFlowProjectionFiled`/`farmPlanFiled` unconditionally and caller rating/product/amount under `whatIf` (`finance.ts:989-999`), feeding `creditDecision`; mutating `request_credit` ignores caller rating/prime.
2. **V34-02 (Medium)** — `get_lender_status` what-if path recomputes borrowing base, covenant breach, rollover, standing band and terms from caller-supplied inputs (`finance.ts:1065-1098`) with output shape identical to recorded status.
3. **V34-03 (Low)** — `project_cash_flow` is payables-only; now explicitly disclosed via `basis`, `receivablesModeled:false` and description (`finance.ts:864-865,907-908`), but the tool name still invites over-reading.

## Now-fixed / re-verified fixed items

- None of the prior V34 findings were resolved in current source. All three were re-opened; V34-03 is now strongly disclosed (still counted Low for naming drift only).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
