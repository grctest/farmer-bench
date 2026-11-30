# Verification — collateral and lien (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived | direct reads + grep | LIEN-02/03/04 reproduce; LIEN-01 resolved |
| LIEN-01 fix confirmed | read fallback JSON tool map | canonical keys present |
| Sale outlets recounted | `grep -rn "lienSaleGuard("` | 17 calls / 15 files (definition excluded) |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 12 files in `prompt_results/entity-readiness/finance/collateral-lien/` |

Evidence labels: all **source-verified**. No runtime-probed claim. Findings removed as resolved: LIEN-01.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational.
