# Dispatcher / phase-budget stress farmer — analysis

**Analysis-only audit.** No source, rules, golden files, fixtures, or `lat.md/` files were modified. No proposed fix was implemented. Nothing was committed. Every fix below is prose only. Runtime probes were provider-free; no live model provider was called.

## Scope

Reproduce the stress-lens analysis of `testing_prompts/07-dispatcher-phase-stress-farmer.md`: an agent that fills every phase with tool calls — saturating round budgets, calling mutations at Night, tripping the 3-strike lock, using `invokeBatch` with failures, reusing `callId`s, attempting multi-day sleep, and checking telemetry/transcripts — then asking whether useful work still completes and the 365-day year ends normally. Seven plumbing areas from prompt §3 are documented separately: **phase budgets, night gates, idempotency, batches, sleep/advance, result codes, progress**.

Scope guardrails from prompt §5 honored: the farmer's home life and post-death succession are out of scope; no limits or phase windows were raised or changed. Bankruptcy freezing the clock and `end_day` day-skipping are reported only as observations, not altered.

## Seed, method, grounding

- **Seed:** `1`, provider-free throughout. **No live model provider was invoked.**
- **Docs read in full:** every non-test `lat.md/*.md` file (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`. Focus: `simulation`, `tools`, `tool-domains`, `error-model`, `runner-internals`, `cli-and-operations`, `tool-plumbing`, `tool-catalog`, `agent-readiness`, `architecture`, `persistence`, `persistence-formats`, `provenance-integrity`, `scheduler`, `testing`, `design-decisions`.
- **Cross-relevance:** `agent-readiness-v2/README.md` plus the `crops-only-farmer`, `solo-diy-farmer`, `large-crew-multi-foreman-farmer`, `land-expansion-leasing-farmer`, `custom-hire-operator-farmer`, `certified-organic-ecosystem-farmer`, `identity-preserved-contract-grain-farmer`, `forage-hay-enterprise-farmer`, `diversified-ancillary-income-farmer`, `risk-first-insurance-farmer` folders; `agent-readiness/findings-and-fixes.md`; `agent-readiness/implementation-status.md`. Several v2 findings are stale because the tree has since been edited; every claim below was re-derived from current source.
- **Reality check:** every source symbol in prompt §4 was opened and traced to a current `src/<path>:<line>` (see per-area docs). The prompt's §3 claims were verified by probe, not assumed.
- **Runtime evidence:** real provider-free probes under `/tmp/opencode/dispatcher-phase-stress-farmer/`, run with Bun 1.3.14 (`node_modules/@oven/bun-linux-x64-baseline/bin/bun`). Commands at the end of this README; no output was fabricated.

### Probe environment notes (disclosed)

- The first full-year **persisted** probe wrote a SQLite run store in `/tmp` (200 MB tmpfs) and hit `SQLITE_FULL` at ~100 MB after ~1400 phase commits; `/tmp` was cleaned and the year-progress probe re-run without persistence. The 3-day sleep probe supplies the per-phase snapshot/day-log evidence. The size is a consequence of committing a full state snapshot per phase (1460 ticks), not a correctness failure; `openRunStore` exposes `snapshotRetention` to bound it (`src/farmbench/persistence/run-store.ts:252-257`).
- `lat check` via the MCP wrapper returns "Check failed" with no diagnostics; no `lat` CLI is installed (`lat` not on PATH, no `node_modules/.bin/lat`), matching `agent-readiness/implementation-status.md:190`. No `lat.md/` file was changed by this analysis-only task.
- Concurrent in-flight edits were present in the working tree; line numbers are point-in-time captures of the tree as traced.

## Verdict table per plumbing area

| Area | Verdict | One-line evidence |
|---|---|---|
| Phase budgets | **Guarded** | 5th morning call returns `phaseClosed` (`round_budget_exhausted` → afternoon); next call starts afternoon at round 1. `lockedUntilPhase: 'next phase'` is a fixed string, not a structured phase. |
| Night gates | **Partial** | Mutation at Night → `PHASE_NOT_ALLOWED`, reads and `end_phase` → `OK`; but `dry_run:true` previews of mutation tools are also rejected at Night, contradicting the docs. |
| Idempotency | **Guarded** | Same `callId`+args replays cached envelope; same `callId`+changed args re-executes (hash `985d4c2a…`→`710f1de3…`); `post_custom_offer` count stays 1; `undefined` args → `VALIDATION_ERROR`, no throw. |
| Batches | **Partial** | Failed batch rolls state back exactly (hash unchanged) and guards return `BATCH_TOO_LARGE` / `PHASE_ADVANCEMENT_NOT_FINAL`; but failed-batch attempts leave **no** telemetry record. |
| Sleep / advance | **Guarded** (transcript lag) | 3-day sleep advances 12 ticks and commits 12 day logs + 13 snapshots with no gaps; transcript entries are flushed one commit later (0 immediately after sleep). |
| Result codes | **Partial** | `ok/queued/partial/rejected/error` derive consistently; 6 previously-misclassified domain codes now `rejected`; `NO_OFFER` and `OWNER_CAPABILITY_BLOCKED` still map to `error`. |
| Progress | **Guarded** | 5,836 calls over 1,460 ticks → `yearIndex:1/day:1/morning`, 0 harness errors; an active plant work order reached `complete`/100% under the same load. |

## Summary

The dispatcher's core pressure plumbing holds. Round budgets, the Night mutation gate, composite idempotency keys, transactional batch rollback, per-phase persistence, result-code derivation, and full-year progress all behaved as designed under provider-free stress with seed 1. Several defects recorded by `agent-readiness-v2` were re-verified as **fixed in the current tree**: `undefined`-argument `idempotencyKey` crashes (CF-10b, forage N3), reflection read blocking (CF-7, largely), recoverable domain codes mapping to `error` (CE-7), unregistered auction codes producing `HARNESS_ERROR` (LE-17), and the `dry_run` Night-bypass mutation (crops-only F-07).

The remaining gaps are narrow and mostly documentation/telemetry-level: (1) `dry_run` previews are now blocked at Night with no documented safe preview path; (2) failed-batch attempts are rolled out of the transcript and therefore absent from `sessionOperatorTelemetry`; (3) `lockedUntilPhase` is the literal string `'next phase'` rather than a structured phase; (4) sleep/year-end transcript tails are committed one phase late; (5) two recoverable codes still classify as `error`; (6) `get_observation` is excluded from reflection. No run corruption, no opaque dead end, and no missed phase commit was observed.

## Probe commands

Run from `/workspace/farmer-bench` with `BUN=/workspace/farmer-bench/node_modules/@oven/bun-linux-x64-baseline/bin/bun`:

```sh
$BUN /tmp/opencode/dispatcher-phase-stress-farmer/probe1-budgets-lock.ts
$BUN /tmp/opencode/dispatcher-phase-stress-farmer/probe2-idempotency-batch.ts
$BUN /tmp/opencode/dispatcher-phase-stress-farmer/probe3-night-sleep.ts
$BUN /tmp/opencode/dispatcher-phase-stress-farmer/probe3b-night-reflection.ts
$BUN /tmp/opencode/dispatcher-phase-stress-farmer/probe4-year-progress.ts
$BUN -e "import {TOOL_REGISTRY} from './src/farmbench/tools/registry.ts'; ..."  # tool-surface counts
```

Supporting one-off probes: `plant_field({fieldId:'F-001',cropId:'corn',seedUnits:120})` via `createRun`/`createSession`/`invokeTool`, then 40 heavy-call `end_phase` loops, confirmed `WO-001` reached `status:'complete', progressPct:100`.

## Documents

- [phase-budgets.md](phase-budgets.md)
- [night-gates.md](night-gates.md)
- [idempotency.md](idempotency.md)
- [batches.md](batches.md)
- [sleep-advance.md](sleep-advance.md)
- [result-codes.md](result-codes.md)
- [progress.md](progress.md)
- [findings-and-fixes.md](findings-and-fixes.md)
