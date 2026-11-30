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
