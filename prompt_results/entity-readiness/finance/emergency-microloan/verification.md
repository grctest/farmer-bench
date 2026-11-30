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

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields.
