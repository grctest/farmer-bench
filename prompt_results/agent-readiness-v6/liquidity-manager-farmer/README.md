# Liquidity-manager farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Obligation/projection reads, operating-line/term/emergency borrowing, servicing, covenants/collateral, Night order and reports are source-supported with live ledger/NAV postings. **V34-01 is substantially fixed**: `get_credit_status` now applies caller rating/doc flags only under `whatIf` and lists non-what-if overrides in `ignoredArgs` (`finance.ts:991-1022`). One Medium seam remains (`get_lender_status` what-if shape-identical to recorded status, V34-02) plus a Low naming seam (`project_cash_flow`, V34-03).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day treasury run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 34 §3. Production depth, marketing strategy and land expansion excluded except where a cash decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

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

1. **V34-02 (Medium)** — `get_lender_status` what-if branch (`finance.ts:1096-1129`) recomputes borrowing base, covenant breach, review window, standing band, line limit and extras from caller inputs and returns the same shape as recorded status with only a `whatIf` flag (`:1177+`). `tierCapCents`/`guaranteedAmountCents`/`baseRateBps` are blocked by the closed schema, but the main overrides are admitted.
2. **V34-01 (Low, substantially fixed)** — `get_credit_status` now gates caller overrides behind `whatIf`, echoes recorded flags, and lists ignored args when not what-if (`finance.ts:991-1022`); residual is a hypothetical that remains shape-identical to a decision.
3. **V34-03 (Low)** — `project_cash_flow` is payables-only; strongly disclosed via `basis`, `receivablesModeled:false` and description (`finance.ts:878-879,921-922`), but the tool name invites over-reading.

## Now-fixed / re-verified items

- **V34-01 — SUBSTANTIALLY FIXED (Medium→Low).** The prior "caller document flags override recorded filing flags unconditionally" claim no longer reproduces: overrides are confined to the `whatIf` branch and non-what-if caller keys are enumerated in `ignoredArgs`. The mutating `request_credit` path never accepted caller rating/prime. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 1, Low 1 open finding(s). Resolved: V34-01 — get_credit_status caller overrides. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
