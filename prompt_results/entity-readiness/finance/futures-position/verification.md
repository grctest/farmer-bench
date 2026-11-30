# Verification — futures position (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived | direct reads + grep | FUT-01/FUT-03 reproduce; FUT-02 resolved |
| FUT-02 fix confirmed | read `observe-alerts.ts:399-405,475-486` | absolute ordinals, no same-year filter |
| FUT-01 confirmed | read `quotes.ts:645` vs `market-system.ts:968-977` | base vs standing-widened floor diverge |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 12 files in `prompt_results/entity-readiness/finance/futures-position/` |

Evidence labels: all **source-verified**. No runtime-probed claim. Findings removed as resolved: FUT-02.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — FUT-03 underscore constants are aliases, not a second authority.
