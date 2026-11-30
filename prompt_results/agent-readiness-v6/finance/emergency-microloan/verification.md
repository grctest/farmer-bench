# Verification — emergency microloan (re-run)

Parameters: seed `'3'`, ruleset `standard`, default opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`/check chain/model provider run.

| Check | Method | Result |
|---|---|---|
| All instrument stages re-derived | direct reads of `credit.ts`, `finance.ts`, `lending-night.ts`, finance registry | EM-01..EM-04 open |
| Accrual wiring confirmed | read `finance/lending-night.ts:87` | live Night caller |
| Eligibility search | read `request_emergency_micro` handler and engine draw | no distress predicate |
| Folder created | write | 7 files in `prompt_results/entity-readiness/finance/emergency-microloan/` |
| Source files modified outside deliverables | n/a | none by this audit |

Evidence labels: all **source-verified**. No runtime-probed claim. Findings removed as resolved: none (new pack).
