# Todo v2 — sequenced work packages for the `code_audit_v2` findings

Source findings: `code_audit_v2/summary.md`, `code_audit_v2/benchmark_improvements.md`,
`code_audit_v2/code_smells.md`, `code_audit_v2/best_practices.md`,
`code_audit_v2/performance.md`, `code_audit_v2/error_handling.md`.
Format mirrors `todo/` (v1): Goal, Background (as-is with `file:line`), End state,
Step plan, Acceptance criteria, Verification, Fidelity guardrails, Risks.

## Project policies (apply to every task)

1. **Bun is the runtime, full stop.** No Node-portability work. `Bun.file`,
   `tsconfig.types: ["bun"]` are intentional.
2. **Preservation-first: wire, don't delete.** Uninvoked or unwired code is
   integration debt, not dead code. Order of preference: (a) wire it,
   (b) consolidate duplicates behind one owner with compatibility shims/aliases,
   (c) gate placeholders (`NOT_IMPLEMENTED` envelope, exclude from provider
   schema, keep CLI/test visibility), (d) delete only code with no references,
   no provenance, no tests, and no advertised behavior — with a CHANGELOG entry.
   Never remove functionality to make a refactor or benchmark path simpler.
3. **No comments are deleted.** Tautological comments are enriched in place
   (purpose / ownership / sync-contract), consistent with the v1 docs policy.
4. **Realism and accuracy over speed.** Slower-but-correct wins. Performance work
   in `11-*.md` is fidelity-preserving only: prove bit-identical (or explicitly
   bounded) results before accepting any speedup. Never skip systems, coarsen
   timesteps, or approximate economics to save cycles. Optimize the correct
   system, never the buggy one (perf lands last for this reason).
5. **No silent behavior changes.** Every behavior change ships with a failing-first
   test and, where scores/hashes/ticks move, a CHANGELOG `Comparability:` note
   plus the `Golden-Update` trailer when golden fixtures change.

## Execution order (run one after the other)

| # | File | What | Why this order |
|---|---|---|---|
| 1 | `01-phase-ownership-controller.md` | Single phase-transition authority, unified budgets, day-count fix, `end_day` guard, wire multi-day sleep | P0 validity — simulated time itself is wrong until this lands; unlocks 02, 05, 08 |
| 2 | `02-provider-protocol-fidelity.md` | Native tool calls, honest budgets/failures, abort propagation, telemetry ordering | Model actions are dropped/misclassified until this lands; needs 01's budget truth |
| 3 | `03-economic-integrity.md` | Conservation-tested settlements, engine-owned pricing, transactional tools, fail-loud zone commits | P0 validity — agents can mint cash/score until this lands; independent of 01/02, may run in parallel by a second worker but merge after 01 |
| 4 | `04-realism-materialization.md` | Config-first run build, run-scoped grid world, restore parity, weather-fallback policy | Realism flags currently lie; needs 01's transition authority for grid ticks |
| 5 | `05-nav-basis-leaderboard-fairness.md` | Bankruptcy-authoritative scoring, basis-labeled NAV, exclusion policy, single stats module, observation determinism | Builds on trustworthy time (01), prices (03), and real grids (04) |
| 6 | `06-tool-boundary-validation.md` | Per-tool schemas, dispatcher validation, one error taxonomy, spray-label unification, registry indexes | Depends on 03's engine services (handlers become thin); unblocks trustworthy agent I/O |
| 7 | `07-persistence-evidence-durability.md` | Incremental snapshots, stored hashes, checkpoint-before-archive, atomic writes, locks, paged replay | Makes failures reproducible and archives complete; required before gate work in 08 |
| 8 | `08-validity-gates-recompute.md` | Engine-executed exploit bots, enforced tolerance, scoped waivers, measured V9, honest nightly/perf harnesses | Builds on trustworthy scores (05) + reproducible runs (07) |
| 9 | `09-season-concurrency-robustness.md` | `allSettled` + harness-failure records, bounded worker pool, unique request IDs | Needs 02's failure taxonomy and 07's manifest writes; do before large seasons |
| 10 | `10-structural-cleanup-deprecation.md` | Verbatim domain splits, shared validators, `RunLimits`, placeholder gating, barrel deprecation, comment enrichment | Structural; do after callers are organized (06) and behavior is locked (01–05) |
| 11 | `11-performance-fidelity-preserving.md` | Hot-path caching, dirty-chunk grids, bounded transcripts, lazy replay — all with equivalence proofs | Do last: uses the honest measurement harness from 08 on the final structure from 10 |

## Coverage matrix (every v2 finding → owning task)

- BM-1, BM-2, BM-3, BM-7, BM-17 → 01 · BM-4, BM-9, BM-11, BM-12 → 02
- BM-8 (a–e) → 03 · BM-5 → 04 · BM-6, BM-10 → 05 · BM-13 → 11
- BM-14 → 07 · BM-15 → 07 · BM-16 → 09
- VAL-1..VAL-7 → 08 · PF-13 (perf harness) → 08
- CS-1 → 01 · CS-2 → 03 · CS-3 → 10 · CS-4 → 05 · CS-5 → 02
- CS-6 → 06 · CS-7, CS-8 → 06 · CS-9 → 06 · CS-10 → 10
- CS-11 → 05 · CS-12 → 10 · CS-13 → 10 · CS-14 → 10
- PB-1, PB-3 → 06 · PB-2 → 07 · PB-4 → 09 · PB-5 → 10
- PB-6 → 10 · PB-7 → 02 · PB-8 → 06 · PB-9 → 06
- PB-10, PB-11, PB-12 → 10
- PF-1, PF-2 → 07 · PF-3 → 04 · PF-4, PF-5, PF-6, PF-7, PF-8, PF-10, PF-14 → 11
- PF-9 → 06 · PF-11 → 07 · PF-12 → 09
- EH-1 → 03 · EH-2, EH-4 → 06 · EH-3 → 07 · EH-5 → 03
- EH-6 → 04 · EH-7 → 09 · EH-8 → 01 · EH-9, EH-12, EH-13 → 02
- EH-10, EH-11 → 07 · EH-14, EH-15 → 05

## Per-task contract

Each file contains: Goal, Background (as-is with file:line), End state, Step plan,
Acceptance criteria, Verification (`bun run check`, `bun test`, targeted suites),
Fidelity guardrails, and Risks. A task is done only when its acceptance criteria
and `bun run check` pass. Do not start N+1 until N is green — except 03, which may
be developed in parallel by a second worker and merged after 01.

## First three moves (before any implementation)

1. Write the three failing-first tests: day-count invariant per driver
   (`ticks === days × 4` modulo explicit preludes, task 01), financed-purchase
   conservation (`cashAfter === cashBefore`, task 03), and the `end_phase`
   double-advance regression (scripted `end_phase` in round 1 ≡ backstop close,
   task 01). Confirm all three fail for the reasons the audit predicts.
2. Decide the PhaseController seam (task 01, step 2) on paper: request type,
   transition table from `PHASE_WINDOWS`, wake/sleep handling, and what gets
   recorded per transition. Everything in 02/05/09 hangs off this shape.
3. Freeze the error taxonomy + `AttemptOutcomeRecord` shape (tasks 02/06/09)
   before touching handlers, so 03/06/09 all emit the same codes and records.

(End of file - total 50 lines)
