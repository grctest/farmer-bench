# Agent readiness v6 re-run — the acreage-report and spot-check farmer (prompt 91)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** four gaps remain: dual FSA deadline authorities (A-01), no program invariant (A-02), no filing-time preview (A-03), no haircut provenance (A-04). **Still open:** A-01 High; A-02 Medium; A-03 Medium (partial mitigation via get_fsa_payment); A-04 Low. **Resolved since prior audit:** none fully resolved (A-03 partially mitigated).

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (README.md:13); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Acreage filing, spot-check truth, document closure, stacking conflicts and FSA payment/receivable settlement are live in current source. Gaps: two contradictory deadline authorities (A-01), no program-specific invariant (A-02), no filing-time preview from `file_acreage_report` (A-03, partially mitigated by `get_fsa_payment`), and no haircut/pending-balance provenance in the payment readout (A-04).
- **Economic viability: Not verifiable.** No persona-pure fixed-seed A/B; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`).

## Scope

Prompt 91 stages 1–7: filing, spot checks, document closure, stacking, receivables and profit. Yield maximisation, program selection, disaster claims and marketing are out of scope except where a reporting decision changes them.

## Severity counts — Critical 0, High 1, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) | A-01: contradictory election deadlines. |
| 2 Acreage reports | Partially functional | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | A-03: no filing-time preview verdict. |
| 3 Spot checks | Partially functional | [stage-3-spot-checks.md](stage-3-spot-checks.md) | Truth path live; preview only via `get_fsa_payment`. |
| 4 Document closure | Functional (source-only) | [stage-4-document-closure.md](stage-4-document-closure.md) | Closure marker enforced at payment. |
| 5 Stacking | Functional (source-only) | [stage-5-stacking.md](stage-5-stacking.md) | Normalized conflict gates live. |
| 6 Receivables | Partially functional | [stage-6-receivables.md](stage-6-receivables.md) | A-04: haircut provenance absent from readout. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **A-01 (High):** day-30 election deadline and Sep–Dec calibrated signup window both published; `apply_grant` accepts either.
2. **A-02 (Medium):** no `assertProgramsState` in the invariant hub.
3. **A-03 (Medium):** `file_acreage_report` returns `OK` with no `previewVerdict`; a preview exists only via `get_fsa_payment`.
4. **A-04 (Low):** no receivable haircut percentage or pending balance in the FSA readout.

## Now-fixed / resolved items

None of A-01–A-04 are fully resolved. Partial mitigation: `get_fsa_payment` now returns `acreageSpotCheck: readout.verification` (`tools/registry/finance.ts:1287`, `engine/fsa.ts:47,88-95`), so a pre-payment variance preview is available through a **read** tool, though the **filing** tool still has none (A-03). `v6-filing-accuracy-farmer` is a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1668-1676`, **committed-artifact**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).