# Verification — option position (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`, check chain or model provider was run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived | direct reads + grep | OP-01/03/04/05 reproduce; OP-02 resolved |
| OP-02 fix confirmed | read `options.ts:213-220,149-150` and `advanced-systems.ts:726,740,758` | standing factor stored and ledger-consistent |
| Symbols cited by prompt exist | direct reads | all present |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 12 files in `prompt_results/entity-readiness/finance/option-position/` |

Evidence labels: material claims **source-verified** except the scripted-artifact scope note (**committed-artifact**). No runtime-probed claim. Findings removed as resolved: OP-02.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics.
