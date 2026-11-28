# Stage 7 — Cost posting: wages and owner labour

## Claim under audit

Do `settleWorkerPay` and `ownerLaborCostCents` post the wage/owner-labour bill once per cut period through `postLedgerEntry`, with overtime/withholding reconciled, reaching `scoreFarmRun` net margin — and can a caller supply a zero wage?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `labor.ts#settleWorkerPay:169` | source-verified | posts accrued pay + overtime once |
| `labor.ts#assertWithholdingReconciled:221` | source-verified | withholding invariant live |
| `labor.ts#ownerLaborCostCents:414` | source-verified | takes hours; live call passes zero (F-03) |
| `labor-system.ts:835-840` | source-verified | owner `payAccruedCents:0`, `lastSettledPayCents: ownerLaborCostCents(0)` |
| `labor.ts#OWNER_OPERATOR_BANDS:289` | source-verified | overtime multiplier published |
| `scoring.ts#scoreFarmRun` | source-verified | net margin consumes ledger postings |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | hired cut work order | scheduler + labor tools | wage accrues from generic hours | Night `settleWorkerPay`/`postLedgerEntry` | `worker.payAccruedCents`, `lastSettledPayCents` | payroll view | single posting; reaches net margin | `labor.ts:169,221`, `labor-system.ts:894-898` | source-verified |
| Owner | owner-only cut | n/a | `ownerLaborCostCents(0)` → free | Night reset | owner worker record | no owner cost | zero owner labour cost (F-03) | `labor-system.ts:839` | source-verified |

A caller cannot supply a zero wage: `WorkerState.hourlyWageCents` is catalog/role-derived. The real defect is owner labour settling at zero hours. **F-03 (High)**.

## Verdict

**Partially functional (source)** — hired wages post once; owner labour is free. Runtime not re-probed.

## Regression scenarios

Positive: an owner-only flower cut produces a positive owner-labour ledger cost. Negative: owner cut hours produce zero cost; test must fail after F-03 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
