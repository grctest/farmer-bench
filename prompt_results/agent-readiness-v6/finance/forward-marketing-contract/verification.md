# Verification — forward marketing contract (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived | direct reads + grep | FWD-01/02/04 reproduce; FWD-03 resolved |
| FWD-03 fix confirmed | read `observe-alerts.ts:440-466` and `399-405` | all open/pending contracts published |
| Settlement symbols confirmed | read `specialty-contracts.ts`, `timing-curves.ts:1036` | all exist; attribution stale |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 12 files in `prompt_results/entity-readiness/finance/forward-marketing-contract/` |

Evidence labels: all **source-verified**. No runtime-probed claim. Findings removed as resolved: FWD-03.
