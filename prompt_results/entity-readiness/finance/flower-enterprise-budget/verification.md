# Verification — flower enterprise budget (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat season. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived | direct reads + grep | FBE-01..04, FBE-06 reproduce; FBE-05 resolved |
| FBE-05 fix confirmed | read `infrastructure-assets.ts:150,246-260,962` and `scoring.ts:557-564` | cooler kind + NAV bucket present |
| Helper callers checked | grep `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `postFlowerCutLabour` | zero external callers |
| Demand gate search | grep engine for flower demand/capacity | no demand gate found |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 14 files in `prompt_results/entity-readiness/finance/flower-enterprise-budget/` |

Evidence labels: all **source-verified** except the scripted-artifact scope note (**committed-artifact**). No runtime-probed claim. Findings removed as resolved: FBE-05.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate.
