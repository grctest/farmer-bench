# Liquidity-manager farmer — agent readiness v6 (source-only)

Source-only audit of the treasury/solvency tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — debt mutation, Night accrual, covenant tests and lien guards are live with caller rating/prime ignored on underwriting; the read-only credit and lender status what-if paths let caller-supplied documents/ratings reshape the displayed decision, and `project_cash_flow` is explicitly payables-only.
- **Economic viability:** Not verifiable — no fixed-seed 365-day solvency probe was run.

## Scope

Seven stages of prompt 34 §3; treasury only, not production depth, marketing strategy or land expansion except where a cash decision changes them.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Projection | Partially functional | [stage-2-projection.md](stage-2-projection.md) |
| 3 | Borrowing | Fully functional | [stage-3-borrowing.md](stage-3-borrowing.md) |
| 4 | Servicing | Fully functional | [stage-4-servicing.md](stage-4-servicing.md) |
| 5 | Covenants | Partially functional | [stage-5-covenants.md](stage-5-covenants.md) |
| 6 | Alerts | Partially functional | [stage-6-alerts.md](stage-6-alerts.md) |
| 7 | Solvency | Not verifiable | [stage-7-solvency.md](stage-7-solvency.md) |

## Top open issues

- **V34-01 (Medium)** — get_credit_status what-if path can display fabricated documents and rating (tools/registry/finance.ts#get_credit_status:927-1022 (whatIf override :972-998); tools/registry/finance-credit.ts:178-181)
- **V34-02 (Medium)** — get_lender_status what-if path recomputes covenants from caller-supplied inputs (tools/registry/finance.ts#get_lender_status:1029-1195 (whatIf inputs :1070-1098))
- **V34-03 (Low)** — project_cash_flow is payables-only despite "cash flow" name (tools/registry/finance.ts#project_cash_flow:877-919 (receivablesModeled:false :908))

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
