# FarmBench Audit v3 — Executive Summary

## Scope and method

This audit covers the shipped runtime under `src/` only. I read the top-level
READMEs and source code, and intentionally did not consult the planning,
todo, or prior-audit Markdown files. The review combined:

- automated scans across all `src/**/*.ts` files for size, duplication,
  unsafe casts, environment access, wall-clock/RNG use, error handling, and
  resource patterns;
- deep reads of the benchmark-critical paths: `season/`, `runner/`,
  `providers/`, `persistence/`, `validity/`, `tools/`, and the engine facade;
- cross-checks between declared contracts, schemas, and actual call sites.

The codebase is large: **419 TypeScript files, 156,855 lines**, 2,340 exported
functions, 237 agent tools, and 104 files over 500 lines (42 over 1,000).

## Overall assessment

FarmBench has unusually strong determinism and integrity foundations for a
project at this stage: strict TypeScript, safe-integer money, canonical JSON
hashing, branded IDs, seeded RNG, catalog validation, explicit engine/runner
boundaries, path-safe archives, and a real error taxonomy. Those are genuine
strengths and should not be discarded during refactoring.

The central problem is not style. **The scored benchmark pipeline is not
end-to-end connected.** The season runner computes attempts and a manifest, but
never creates a managed run, never writes a run database, score card, archive,
or provider transcript. The commands that inspect scored runs
(`leaderboard`, `report`, `replay`, `verify-run`, `archive-run`) therefore have
no normal-path inputs. In parallel, the agent-facing information boundary is
incomplete: observability levels only transform `get_observation`, while 91
`get_*` tools and the dry-run preview expose raw state. The tool interface is
also under-specified: only 3 of 237 tools declare an input schema, so most
agents receive tool names without parameter contracts.

The result is a system whose engine is more trustworthy than its measurement
layer. The `run` command's default no-op driver is only a plumbing check, and
the batch `season` path is not yet a scored-archive producer. The highest-ROI
work is to connect the existing persistence, provenance, and evidence
components into the season path, then tighten the observation and tool
contracts before growing the engine further.

## Severity legend

| Severity | Meaning in this audit |
|---|---|
| **High** | Changes benchmark validity, scoring, reproducibility, data retention, security, or normal-path resource use. Fix before publishing or comparing results. |
| **Medium** | Significant maintainability, correctness-risk, or performance issue. Address in the next refactor wave. |
| **Low** | Consistency, polish, or latent risk with limited current impact. |

## Top findings

| ID | Finding | Severity | Why it matters |
|---|---|---|---|
| **B-01** | Season execution never persists runs, score cards, archives, or transcripts | High | `leaderboard`, `report`, `replay`, `verify-run`, and `archive-run` have no data to consume from the normal benchmark path. |
| **B-02** | Observability is bypassed by 91 read tools; dry-run returns the full preview state | High | Noisy/delayed/missing information modes can be trivially defeated, invalidating robustness claims and leaking hidden state. |
| **B-03** | Tool contracts are under-specified (3 input schemas for 237 tools) | High | Agents must guess parameters; text-protocol prompts list only names, and handler defaults silently coerce invalid input. |
| **B-04** | Ranking mixes failed attempts and duplicate seeds | High | Failed attempts are excluded from some medians but included in others; `--runs N` repeats the same engine seed, so deterministic duplicates inflate sample counts. |
| **B-05** | Result/manifest sealing and provenance are unwired | High | `createSealedRunResultRecord`, provenance fingerprints, `archiveSeal`, and content hashes exist but are not written or verified on read. |
| **B-06** | Provider transcripts, tool arguments, and model settings are lost | High | Published results cannot be audited or reproduced at the action level. |
| **EH-01** | Handler/harness exceptions become benign tool errors and runs continue | High | Engine programming bugs can be scored as agent behavior instead of failing the attempt. |
| **PF-01** | Persistence writes a full canonical state snapshot every phase, plus duplicate task/memory rows | High | When wired, a 365-day run writes ~1,460 full state blobs with synchronous durability settings. |
| **INT-01** | Catalog-driven systems are partially disconnected (equipment tick view, supply shocks, climate catalog, ecosystem programs) | High | Validated catalog values are not the single source of truth; runtime physics silently uses fallbacks or hard-coded values. |
| **CS-02** | Dispatcher and direct execution paths diverge | High | Direct drivers skip state availability, schema validation, developed observation projection, and error classification, so results can depend on execution path. |
| **PF-02** | Hot paths repeatedly serialize large state (reflection eligibility, envelopes, prompts, snapshots) | Medium | Dispatch overhead grows with run history and can distort benchmark timing or trigger context failures. |
| **CS-01** | Giant functions and modules | Medium | `manageBees` (~1,300 lines), `createLivestockSystem` (~1,090 lines), and 42 files over 1,000 lines are hard to review, test, and change safely. |

## Recommended sequencing (maximum ROI)

### Phase 0 — Make scores trustworthy before scaling evaluations

1. Wire the managed run lifecycle into `orchestrateSeason`: catalog load once,
   `createManagedRun`, `SessionPersistence`, `finishManagedRun`/`failManagedRun`,
   score card, manifest, archive, and cleanup.
2. Persist a bounded provider/tool transcript with argument hashes (or bounded
   arguments), usage, timing, and failure class.
3. Enforce one agent-visible projection for every read tool and remove
   `previewState` from agent-facing dry-run data.
4. Add declared input schemas to every non-placeholder tool; reject invalid
   required arguments instead of falling back to defaults.
5. Promote `QUEUED` and `PARTIAL_FILL` to explicit success statuses and wire
   `classifyFailure` into session outcomes.

### Phase 1 — Make comparison meaningful

1. Derive unique per-attempt seeds (or document `runCount` as sampling
   replicates) and fix pilot repeat counting.
2. Exclude failed attempts consistently from `medianNavByModel`, leaderboards,
   and result-file loading; require a minimum number of ranked attempts.
3. Seal and verify result provenance and season manifests; reject overwriting
   a finalized manifest silently.
4. Reconcile Gate V2's exclusion rule with the manifest's
   `excludedFromRanking`.
5. Wire preflight, model settings, observability/perturbation/difficulty
   options into the season CLI.

### Phase 2 — Performance and resource correctness

1. Replace per-phase full snapshots with a checkpoint/delta strategy, or at
   minimum stop duplicating work orders and memory into side tables.
2. Cache context-window discovery, tool schemas, available-tool lists, and
   catalog loads per attempt/season.
3. Bound idempotency and transcript memory; clear per-phase caches.
4. Stream or cap archive export/import; enforce limits before decompression.
5. Fix timeout cancellation so timed-out provider requests stop consuming
   quota.

### Phase 3 — Maintainability

1. Collapse the dispatcher and direct execution paths into one core with
   strategy hooks.
2. Split `manageBees`, `createLivestockSystem`, and the largest registry files
   along domain/action boundaries.
3. Remove duplicate helper implementations and constant copies; make the
   engine constant inventory the only source.
4. Add generated public-surface/manifest checks and a function-complexity gate.

## What is already strong

- **Determinism discipline.** The simulation engine avoids `Math.random` and
  wall-clock time in state-changing code; stateless seeded RNG and canonical
  JSON hashing are used consistently.
- **Strict typing.** `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, and Biome `noExplicitAny` are enabled; there
  are no explicit `any` types and no `@ts-ignore` escapes.
- **Economic correctness.** Money is safe-integer cents; rounding helpers,
  ledger balance checks, NAV reconciliation, and score-card validation exist.
- **Catalog integrity.** TypeBox + a shared Ajv instance, file-to-ID checks,
  cross-reference validation, and a catalog content hash are implemented.
- **Boundaries.** `scripts/check-architecture.ts` prevents engine imports of
  tools, providers, runner, observation, and persistence.
- **Operational safety.** Run locks, atomic writes, archive path validation,
  checksum manifests, secret redaction, and stable error codes are already
  present in the persistence/provider layers.

## Reading guide

| Document | Focus |
|---|---|
| [code_smells.md](./code_smells.md) | SOLID/DRY/KISS, duplication, naming, giant modules, layering |
| [benchmark_improvements.md](./benchmark_improvements.md) | Benchmark architecture, measurement accuracy, data collection, statistics, execution flow |
| [integration_gaps.md](./integration_gaps.md) | Implemented but unwired functionality and where each piece should be connected |
| [best_practices.md](./best_practices.md) | TypeScript idioms, modularization, validation, API design, cleanliness |
| [performance_concurrency.md](./performance_concurrency.md) | Hot paths, allocations, memory growth, async/parallelism, persistence cost |
| [error_handling.md](./error_handling.md) | Failure classification, silent errors, edge cases, robustness, security-sensitive paths |
