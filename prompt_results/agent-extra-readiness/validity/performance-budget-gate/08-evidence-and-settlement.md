# Stage 8 — Evidence and settlement

**Question.** Does a budget breach block publication, or only produce an advisory profile?

## End-to-end answer: advisory only

Tracing the full loop with a real `--seed 1` season and a real breached profile:

1. **Orientation** — budgets/baseline invisible to tools (stage 1).
2. **Measure** — `runPerformanceSuite` exercises all six budget labels and passes (stage 2).
3. **Per-sample** — `checkBudget` can set `pass:false` (stage 3), but only in `selfCheck.performance`.
4. **Baseline compare** — `comparePerformanceProfile`/`PERFORMANCE_BASELINE`/`runPerformanceProfile` have no production caller (stage 4).
5. **Breach** — inflating `scoring_full.p95Ms` to 751 ms yields `failures:["scoring_full: p95 751ms > 750ms"]` (stage 5).
6. **Calibration** — `calibrationAcceptanceGate` decides only inside a report script (stage 6).
7. **Release wiring** — no performance/calibration command in `RELEASE_COMMANDS`; `ValidityEvidence` has no performance field; V1–V9 contain no performance gate (stage 7).

The observed settlement is a **profile artifact with no decision attached**. In the probe, `validityReleaseReport(collectAutomatedValidityEvidence())` returned gate ids `V1..V9` with no performance gate, evidence keys `["v6","v7","v9"]`, and `publishable:false` solely because evidence sections were missing (fail-closed on absence), not because of the breach. With a fully populated evidence file and the same breach, `publishable` would be `true` — the p95 never enters the function.

This contradicts the intent in `lat.md/validity.md#Publication gates` ("a publish/no-publish decision with evidence text") and `#Calibration and performance` / `#Performance profile evidence`, which present the baseline comparison as part of gating. `lat.md/validity-evidence.md#Automated evidence assembly` says evidence is "marked complete only when every section is present" — but the performance section is not among the sections at all.

## What works

- Per-sample budget measurement is real, seeded, warmed up, and median-based.
- Profile measurement is real (p50/p95/max, CPU, heap, machine metadata, fresh persistence stores).
- The baseline comparator correctly identifies a specific breached label at 3× tolerance.
- The calibration acceptance gate is genuinely fail-closed when invoked.
- V1–V9 and `validityReleaseReport` are real, deterministic, and fail closed on missing evidence.

## What is broken for an agent

- The three working detectors are disconnected from the one decision that matters. A breached performance budget/baseline produces an annotated profile, never a blocked release.
- The agent cannot observe the breach through tools, cannot trigger a gate, and cannot change its season plan in response.

## Exact fix summary

1. `src/farmbench/validity/gates.ts#ValidityEvidence/#ValidityGateId/#evaluateValidityGates`: add `v10` budget+baseline evidence and `V10 Performance budget` gate; extend `v8` with `calibrationAcceptanceGate` result.
2. `scripts/validity-gates.ts#runSelfCheck/#runCollection`: run `runPerformanceProfile` + `comparePerformanceProfile`, attach results to evidence, and make `release.publishable` depend on them.
3. `scripts/release.ts#RELEASE_COMMANDS`: add a `validity-performance` step; keep fail-fast loop.
4. `src/farmbench/public/ops-validity.ts` + observation/dispatcher: expose budget/baseline/gate status to the agent.
5. `scripts/unused-exports-baseline.json`: drop `runPerformanceProfile`/`summarizeBudgetChecks` once wired.
6. Tests: add breach→blocked-release coverage (currently only a passing synthetic assertion at `tests/unit/zz-todo-v3-contracts.test.ts:257-279`).
