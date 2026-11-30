# Verification — warehouse receipt (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| All instrument stages re-derived | direct reads of `lender.ts`, `credit.ts`, registries | WR-01..WR-04 open |
| Receipt record search | grep `warehouse.?receipt`/`grainWithReceipts` in engine | no pledge-time receipt record |
| Guard wiring counted | grep `lienSaleGuard(` | 17 call sites / 15 files |
| Folder created | write | 9 files in `prompt_results/entity-readiness/finance/warehouse-receipt/` |
| Source files modified outside deliverables | n/a | none by this audit |

Evidence labels: all **source-verified**. No runtime-probed claim. Findings removed as resolved: none (new pack).

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium.
