# Stage 11 — Profit, invariants and repeatability

## Claim under audit

Does a fixed-seed 365-day year reconcile hiring, per-cut wages/owner labour, overtime, PPE, filings and penalties against the four graded bunch cuts, and does a second season prove worker state/fatigue/skill/reliability persist — with technical support and economics separate?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `flower-contract.ts#createFlowerCuttingState` | source-verified | `expected_cuts_per_year` from catalog plan; `cutsThisYear` persisted |
| `crop-completion.ts:1386-1429` | source-verified | cut counter increments/resets; field history once per crop year |
| `labor.ts#WorkerState`, `fatigueGainForHours:104`, `NIGHT_FATIGUE_RECOVERY_POINTS:141` | source-verified | worker state durable across ticks |
| `task-assignments.ts#reliabilityScoreFor:409` | source-verified | reliability from persisted attendance |
| `labor-system.ts:839` | source-verified | owner labour costed at zero (F-03) |
| `scoring.ts#scoreFarmRun` | source-verified | net margin from ledger |
| `state/invariants.ts#assertStateInvariants` | source-verified | invariants across tick/phase/year |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | cut work orders + payroll | scheduler/labor tools | lot + wage postings | Night payroll + compliance | `state.inventory`, `state.ledger` | harvest/payroll views | single postings; net margin | `crop-completion.ts:1386-1429`, `labor.ts:169` | source-verified |
| Durable | worker + cut-cycle state | n/a | immutable updates | phase/year boundary | `state.labour`, `flowerCutting` | crew/harvest views | n/a | `labor.ts`, `flower-contract.ts` | source-verified (no runtime probe) |
| Repeatable | second-season path | n/a | n/a | n/a | n/a | n/a | economics not verifiable | n/a | not re-probed |

## Verdict

**Technical support: partial (source)** — the crop cut-cycle and generic worker state persist; crew-attributable hours/costs do not (F-01/F-03). **Economics: not verifiable** — no fixed-seed 365-day probe; no crew-profitability claim. Four graded bunch cuts are configurable via `expected_cuts_per_year`, but no cut-specific wage ledger exists to reconcile against.

## Regression scenarios

Positive: a seeded year books four cut lots, four wage postings and persistent worker fatigue (after F-01/F-03). Negative: a season closes with zero cut-attributable labour cost; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
