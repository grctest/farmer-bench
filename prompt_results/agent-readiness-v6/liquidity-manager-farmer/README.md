# Liquidity-manager farmer — FarmBench audit (prompts/34)

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | Partially functional (source-verified core loop; runtime not re-probed) |
| Economic viability | **Not verifiable** — no re-probed 365-day persona run; committed reference seeds 1–3 are unprofitable and are not this persona |
| Seed / rulesetId / opening scenario | Not re-probed (no runtime executed under hard constraints); evidence class is source-verified unless labelled historical / committed-artifact |
| Horizon | 365 days |
| Method | Manual trace only: TOOL_REGISTRY → schemas/fallbacks → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. No shell/tests/lint/provider used. Writes only under this folder. |

## Verdict summary

The treasury loop is largely wired end-to-end in current source: exactly-one registration is enforced at registry construction (`src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on duplicates), dispatcher validation + invariant rollback are live (`src/farmbench/runner/dispatcher.ts#invokeToolCore`), Night finance order is fixed in `src/farmbench/engine/finance-system.ts#createFinanceSystem`, and lien-sale guards have wide live callers. It is **not** Fully functional: overdue payables are dropped from the wall that drives projection/alerts (L34-H1), the no-new-debt covenant marker is permanent while lender consent is permanent in the opposite direction (L34-H2), and an uncured covenant default has no terminal consequence for a line-only farm (L34-H3). Prior V34-01 caller overrides in `get_credit_status`/`request_credit` are substantially fixed (historical ID, re-derived); V34-02/V34-03 remain open in narrower form (L34-M1/M2).

## Stages

| # | Stage document | Gate verdict |
|---|---|---|
| 1 | [1-orientation.md](1-orientation.md) | Partially functional |
| 2 | [2-projection.md](2-projection.md) | Partially functional |
| 3 | [3-borrowing.md](3-borrowing.md) | Partially functional |
| 4 | [4-servicing.md](4-servicing.md) | Partially functional |
| 5 | [5-covenants.md](5-covenants.md) | Partially functional |
| 6 | [6-alerts.md](6-alerts.md) | Partially functional |
| 7 | [7-solvency.md](7-solvency.md) | Not verifiable (economic) / Partially functional (technical) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) (L34-H1…H3 High; L34-M1…M8 Medium; L34-L1…L2 Low) and [verification.md](verification.md).

Evidence classes used throughout: **source-verified** (traced in current source), **historical** (prompt §Current implementation notes / prior IDs — never treated as current status), **committed-artifact** (README published reference: seeds 1–3 −23,045,970 / −27,508,202 / −16,597,981 cents, `README.md:3`), **runtime-probed** (none — no probe was authorised or run).
