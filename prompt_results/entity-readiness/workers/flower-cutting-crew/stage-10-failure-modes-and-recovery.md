# Stage 10 — Failure modes and recovery

## Claim under audit

For each guard (no worker, unqualified worker, no-show, over-shift hours, missing PPE, dangerous heat, dry/overdue cutter, rejected filing, refusal to pay, over-capacity cooler), is the rejection specific and non-destructive with a disclosed next enabling tool, and do invariants hold?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `scheduler/index.ts#operatorQualifiedForOperation:270` | source-verified | unqualified operator gate (generic, not cut-specific) |
| `workforce.ts#workerAvailable`, `task-assignments.ts#noShowProbFor:422` | source-verified | availability/no-show gates |
| `labor.ts#workerWithinDailyShiftCap:323` | source-verified | over-shift guard |
| `labour-compliance.ts#ppeHazardFactor:168`, `buyPPE:441` | source-verified | PPE gate + enabling tool |
| `safety-system.ts#heatInjuryFactor:73` | source-verified | heat factor |
| `flower-contract.ts#flowerHarvestReady` / `crop-completion.ts:1272-1282` | source-verified | dry/overdue/window-outside cut throws specific `TypeError` |
| `labour-compliance.ts#fileLabourFiling:234`, `advanceLabourComplianceNight:342` | source-verified | filing/penalty guards |
| `state/invariants.ts#assertStateInvariants` | source-verified | invariant checks across ticks |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | each guard returns before mutation | n/a | non-destructive | n/a | invariants hold | specific code/reason + enabling tool | no cash mint | cited symbols above | source-verified |

Generic guards are specific and non-destructive. The material failures are **omissions**, not bad rejections: there is no cut-specific qualification (F-02), no positive-hours requirement (F-01), and no cut-gloves/heat gate (F-05), so those guards cannot fire for a flower cut at all. Over-capacity cooler and refusal-to-pay paths are generic storage/payroll guards, not cut-specific.

## Verdict

**Partially functional (source)** — existing guards sound; cut-specific guards absent. Runtime not re-probed.

## Regression scenarios

Positive: a cut outside its window is refused with a specific reason and no state loss. Negative: a no-show cutter still completes a cut; test must fail after F-01/F-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
