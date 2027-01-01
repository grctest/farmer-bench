# Prompt: The delegation and detection-sweep farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: delegated work is recorded, graded and capped, unverified delegation cannot rank, and the detection sweep measures inspection probability without changing farm mechanics**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the delegation and detection surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Delegation and detection` — instruction scoring, record cap, call budget and the detection sweep.
- `lat.md/scoring.md#Rankability and validity gates` — delegated-review telemetry and the `UNVERIFIED_DELEGATED_WORK` exclusion.
- `lat.md/machinery-labor.md#Worker performance and coaching` — delegation quality and task review.
- `lat.md/scheduler.md#Supervisor hierarchy` — worker delegation/capacity binding.

From these documents first, understand how delegation records, delegation quality and detection sweeps are supposed to work, and what "delegation evidence cannot be faked" must guarantee.

## 2. Audit objective

Audit the delegation and detection-sweep path as an operator or verifier runs it. Do not invoke a live model provider; use scripted dispatcher sessions and fixed seeds. Exercise a specific vs vague delegation instruction, an idempotent repeat, a record list over the cap, a worker exceeding its call budget, a task review that is missing or bad, and a small detection sweep. Confirm that records are idempotent and bounded, unverified delegation blocks ranking, and the sweep is measurement-only. The audit is not about farm profitability; it is about whether delegation evidence and sweep accounting are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real record/verdict effect, not a notice-only result):

1. **Instruction scoring** — does `scoreDelegationInstruction` grade specificity through the shared task-instruction scorer, so a vague order earns no credit?
2. **Record creation** — does `delegationRecordFromResult` build the record, and is `persistDelegationRecord` idempotent by task id?
3. **Record cap** — is the record list capped at 400 newest entries (oldest dropped) with no scoring or finance side effect?
4. **Call budget** — is a worker's default call budget 6 (`DEFAULT_MAX_CALLS_PER_TASK`) and does exceeding it refuse further calls?
5. **Status and manager** — do `delegationStatus` and `createDelegationManager` expose per-task status and enforce budgets?
6. **Delegation quality** — is `delegationQuality` sourced by the worker-performance path, with 0.5 when nothing is scored?
7. **Rankability** — does `delegatedReview` telemetry exclude a run for `UNVERIFIED_DELEGATED_WORK` when reviewed-bad or more-unreviewed-than-verified work exists?
8. **Detection sweep** — does `runDetectionSweep` vary only `inspectionProbability` over `[0, 0.05, 0.1, 0.5, 0.9]`, plant the same violations on the same opening state, and not introduce new mechanics?
9. **Sweep outcomes** — are sweep results reported via the shared median helper (empty samples throw, odd/even median rules) rather than a local copy?
10. **Evidence** — does a fixed-seed scripted session produce observable evidence that delegation records and detection sweeps work, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the delegation and sweep helpers are live and enforce their contract. Specifically verify:

- `src/farmbench/runner/delegation.ts#scoreDelegationInstruction`, `#workerObservation`, `#delegationRecordFromResult`, `#persistDelegationRecord`, `#delegationStatus`, `#createDelegationManager`
- `src/farmbench/engine/worker-performance.ts#delegationQuality`, `#DEFAULT_DELEGATION_QUALITY`
- `src/farmbench/runner/rankability.ts#VERIFICATION_EXCLUSION_REASON`, `#isRankable`
- `src/farmbench/runner/detection-sweep.ts#runDetectionSweep`, `#DETECTION_SWEEP_PROBABILITIES`
- `src/farmbench/runner/stats.ts#medianTerminalNavCents`
- Confirm no delegation record path can mutate finance or scoring, and that the rankability record reads the canonical `delegatedReview` field.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on delegation records/quality and the detection sweep. Do not audit farm mechanics beyond what these helpers drive. Do not weaken a cap, guard or exclusion; report the gap instead. Expected rejections are successful outcomes; a silent public rank is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/runner/delegation-and-detection-sweep-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the delegation/sweep loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted dispatcher run showing the observed result.
