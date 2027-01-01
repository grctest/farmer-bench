# Verification

Audit date: 2026-12-29. Re-derived from the current `src/` and `lat.md/` tree, plus fixed-seed (`seed: "1"`) dispatcher probes under `probes/`.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read the current file and traced the live caller chain to an observable effect. |
| `runtime-probed` | Executed a fixed-seed (`seed: "1"`) dispatcher probe; output saved in `probes/*.out`. |
| `test-verified` | Ran the focused existing test suites. |
| `docs-verified` | Checked the claim against the relevant `lat.md` document. |
| `reference-artifact` | Inspected the committed `docs/reference/scripted-year-baseline.json` for year-scale context (not a fresh run). |

## Runtime probes

| Probe | Command | Key observed result |
|---|---|---|
| Locks | `bun prompt_results/agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/probes/probe-locks.seed1.ts` | `unlay_machine` with bad id: `UNKNOWN_MACHINE`, `UNKNOWN_MACHINE`, `LIMIT_REACHED`; lock payload `{lockedUntilPhase:"next phase", clearingPhase:"afternoon", expectedRecoveryTick:1}`; state hash unchanged; `get_observation` shows `phaseLocks`; after `end_phase` lock clears and call returns `UNKNOWN_MACHINE`; unknown tool: `NOT_FOUND`, `NOT_FOUND`, `LIMIT_REACHED`. |
| Dry run | `.../probes/probe-dry-run.seed1.ts` | 526 tools, 352 dry-run admitted, 352 schema-advertised, 0 mismatches; `hire_worker` preview `stateChanged:true` with `previewChanges` and unchanged live hash; `get_observation` and `deliver_to_coop` dry-run rejected `VALIDATION_ERROR /dry_run`; `lay_up_machine` dry run `PREVIEW_ONLY`/`stateChanged:false` while real call posts 8,500¢; `advance_one_day` dry run `stateChanged:false` while real call advances to day 2; `rest_until_fit` absent. |
| Observation | `.../probes/probe-observation.seed1.ts` | `buildObservation` has 7 deadlines but no `phaseLocks`/`rounds`; `get_observation` has 7 deadlines (all enabling tools registered), `phaseLocks: []` at baseline and populated while locked; post-hire observation crew 0 → 1. |
| Settlement | `.../probes/probe-settlement.seed1.ts` | Two seed-1 runs of the same observe/dry-run/3-strike/end-phase/retry/hire sequence are byte-identical (`finalHash: 12c21a71…`); dry run and lock never mutate state; retry after phase clear returns `UNKNOWN_MACHINE`. |

Probe files and full outputs are under `probes/`:

- `probes/probe-locks.seed1.ts` / `.out`
- `probes/probe-dry-run.seed1.ts` / `.out`
- `probes/probe-observation.seed1.ts` / `.out`
- `probes/probe-settlement.seed1.ts` / `.out`

## Focused tests

```
bun test tests/unit/runner/dry-run-safety.test.ts tests/unit/tools/registry-contract-parity.test.ts
bun test tests/unit/runner/dispatcher.test.ts
bun test tests/unit/runner/dispatcher-tool-matrix.test.ts
```

- `dry-run-safety.test.ts` (1) + `registry-contract-parity.test.ts` (4): **5 pass, 0 fail** (1,084 assertions).
- `dispatcher.test.ts`: **25 pass, 2 fail**. The two failures are unrelated to this lens: `persists every phase resolved by end_phase and end_day` fails at `dispatcher.test.ts:319` (`expect(misplaced).toHaveLength(1)` received 2 — batch guard returns one envelope per call), and `does not advance in-memory state when phase persistence fails` timed out at the default 5 s (passes with `--timeout 120000`). The lock test `the third identical unknown call is locked for the phase` passes.
- `dispatcher-tool-matrix.test.ts`: **4 pass, 4 fail**. The relevant failure is `dry_run previews leave farm state untouched`, which aborts the dry-run sweep at `set_tax_election` with `HARNESS_ERROR` (`NO_BASIS` unregistered, finding **F9**). The other three failures are pre-existing expectation drift unrelated to this lens: unknown-tool code `NOT_FOUND` vs expected `UNKNOWN_TOOL`, prerequisite-vs-phase guard order, and round-budget diagnostics.

## Source anchors and live caller chains

| Symbol | File | Live caller chain / effect |
|---|---|---|
| `invokeTool` | `src/farmbench/runner/dispatcher.ts:961` | Providers (`providers/session.ts:1359,1384`), play (`play.ts:246`), personas, scripted driver (`scripted.ts:193,967`), delegation (`delegation.ts:299`), lifecycle drivers. |
| `invokeToolCore` | `src/farmbench/runner/dispatcher.ts:1122` | Lock checks at `1191`/`1369`; dry-run guard `1248`; `advance_one_day` dry-run `1423`; observation decoration `1685`; failure counting `1739-1747`; clearing `840-841`, `1544-1545`, `1700-1701`, `1727-1728`. |
| `phaseLockRecovery` | `src/farmbench/runner/dispatcher.ts:147` | Called by both lock payloads (`1199`, `1377`) and `sessionOperatorTelemetry` (`651`). |
| `invokeDryRun` | `src/farmbench/tools/dry-run.ts:27` | Called by `withDryRun` (`dry-run.ts:65`); `withDryRun` is applied by `withDryRunEntries` at `registry.ts:887-888`. |
| `withDryRun` / `withDryRunEntries` | `src/farmbench/tools/dry-run.ts:60,71` | `TOOL_REGISTRY` (`registry.ts:887`); public re-export `public/ops-tools.ts:5-7`. |
| `toolAcceptsDryRun` | `src/farmbench/tools/registry.ts:252` | Dispatcher (`dispatcher.ts:1248`), `validateToolArgs` (`tool-validation.ts:259-261`); `TOOL_REGISTRY` overwrites per-tool flag at `registry.ts:893`. |
| `DRY_RUN_DOMAINS` | `registry.ts:236` and `input-schema-fallbacks.ts:391` | Duplicated; schema side used by `registry/schema-extras.ts:32`. |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `get_observation` (`registry/observe.ts:350`), play (`play.ts:176`), delegation (`delegation.ts:123`), validity (`validity/performance.ts:188`). |
| `withObservationRounds` / `PhaseLockView` | `src/farmbench/tools/tool-codes.ts:113 / 101` | `invokeToolCore` (`dispatcher.ts:1685`) for `get_observation`. |
| `deliver_to_coop` `acceptsDryRun: true` | `src/farmbench/tools/registry/community.ts:522` | Overwritten by `TOOL_REGISTRY` (`registry.ts:893`); rejected at `dispatcher.ts:1248`. |
| `lay_up_machine` / `unlay_machine` dry-run branch | `src/farmbench/tools/registry/machinery-logistics.ts:1638,1808` | Wrapped by `withDryRun`; returns `PREVIEW_ONLY` with unchanged state. |
| `advance_one_day` | `src/farmbench/tools/registry/labor.ts:867` | Dry-run special case at `dispatcher.ts:1423`. |

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/error-model.md#Tool result codes` (line 17) | yes | canonical code union and dispatcher narrowing |
| `lat.md/tool-domains.md#Dry run` (line 19) | yes | `rest_until_fit` mention is stale (F7) |
| `lat.md/tools.md#Observations` (line 25) | yes | deadlines + `lockedUntilPhase` contract |
| `lat.md/tool-catalog.md` (line 97) | yes | `rest_until_fit` mention is stale (F7) |

## Reference artifact check

`docs/reference/scripted-year-baseline.json` (not regenerated):

- `kind: "reference-year-baseline"`, `schemaVersion: 2`, `days: 365`, `years: 1`, `seeds: ["1","2","3"]`, `ruleset: "standard"`.
- Seed 1: `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `finalHash: "362bcd64…"`.
- No lock / deadline / dry-run counters; `src/farmbench/runner/scripted.ts` never calls `dry_run` or uses lock metadata.

## Limitations

- **Year-scale live run not executed.** A single `end_phase`/`advance_one_day` costs several seconds in this environment, so a full 365-day / 1,460-tick dispatcher year would take hours. Year-scale evidence therefore relies on the source trace of the 365-day horizon, the committed seed-1 reference artifact (legacy ruleset, no lock/dry-run counters), and the short deterministic `seed: "1"` dispatcher probes above.
- The `dispatcher.test.ts` batch-guard failure is an existing test issue unrelated to locks/deadlines/dry runs; it is recorded here for transparency and not fixed.
- No live model provider was invoked.

## What was not modified

No files under `src/`, `tests/`, catalogs, config, or `lat.md/` were modified. Only this report folder and its `probes/` were written.

## Post-implementation verification (2026-12-31)

All commands were run from `/workspace/farmer-bench`. Original probe outputs (`probes/*.seed1.out`) were left untouched; fresh outputs are stored as `probes/*.seed1.after.out`.

### Regression test (new)

```
bun test tests/unit/runner/locks-deadlines-dryrun.test.ts
```

Result: **7 pass, 0 fail** (26 assertions). Covers: `buildObservation` `phaseLocks` projection; known-tool 3-strike lock payload (`lockedUntilPhase === clearingPhase === "afternoon"`, `expectedRecoveryTick: 1`) and clearing on `end_phase`; `lay_up_machine` faithful dry run; `advance_one_day` dry-run refusal; `deliver_to_coop` admitted preview; `set_tax_election` `NO_BASIS` domain code; single `DRY_RUN_DOMAINS` identity.

### Existing focused tests touched

```
bun test tests/unit/runner/dry-run-safety.test.ts tests/unit/tools/registry-contract-parity.test.ts
```
- `dry-run-safety.test.ts`: 1 pass.
- `registry-contract-parity.test.ts`: 6 pass, 0 fail (3,283 assertions) — dry-run schema/validation parity holds for every registered tool.

```
bun test tests/unit/runner/dispatcher-tool-matrix.test.ts -t "dry_run previews leave farm state untouched"
```
- 1 pass, 0 fail (437 assertions) — previously failed at `set_tax_election` with `HARNESS_ERROR`.

```
bun test tests/unit/runner/dispatcher-phase-stress-readiness.test.ts tests/unit/runner/m6-hardening.test.ts
```
- 17 pass, 1 fail. The single failure (`m6-hardening.test.ts` "a rejected final-round call closes the phase...") is unrelated: `start_work_order` on seed `round-budget-failure-test` returns `PRECONDITION_FAILED / WORK_WINDOW_CLOSED / SMOKE_RESTRICTED`, confirmed by a standalone seed-1 probe. All lock-related tests pass.

```
bun test tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts
```
- 17 pass, 1 fail. The touched GT-008 `lay_up_machine` dry-run test passes. The one failure (`GT-001 ... zero-bushel haul ...` expects 0, received 6.3) is unrelated pre-existing expectation drift.

### Typed check

```
timeout 180 bunx tsc --noEmit -p tsconfig.locks-dryrun-check.json
```
- Timed out at 180 s (exit 124) in this environment; recorded as environment-limited. No type errors were reported before timeout.

### Lint / format

```
bunx biome check <touched files>
```
- Format and import-order errors fixed on the touched files; only pre-existing warnings remain (shadowed locals, unused imports in `machinery-logistics.ts`, one informational ternary in `registry.ts`).

### Fresh probe runs (`seed: "1"`)

| Probe | Command | Result |
|---|---|---|
| Locks | `bun prompt_results/.../probes/probe-locks.seed1.ts > probes/probe-locks.seed1.after.out` | `lockedUntilPhase: "afternoon"`, `clearingPhase: "afternoon"`, `expectedRecoveryTick: 1`; state unchanged across failures; lock clears after `end_phase` |
| Dry run | `bun prompt_results/.../probes/probe-dry-run.seed1.ts > probes/probe-dry-run.seed1.after.out` | 539 tools, 370 admitted, 370 advertised, `mismatches: []`; `deliverToCoopRegistryAcceptsDryRun: true`; `lay_up_machine` preview `OK` with `stateChanged:true` and real preview changes while live hash unchanged; `advance_one_day` dry run `VALIDATION_ERROR` at `/dry_run`; `restUntilFitPresent:false` |
| Observation | `bun prompt_results/.../probes/probe-observation.seed1.ts > probes/probe-observation.seed1.after.out` | `get_observation` carries `deadlines` and `phaseLocks` matching telemetry; direct `buildObservation(state)` still omits session-scoped locks unless `phaseLocks` is supplied via the new option |

Note: the probes' `hire_worker` mutation step now hits an unrelated schema validation error (`role: "field"` no longer accepted by the current schema); this does not affect the lock/deadline/dry-run assertions above.

### Limitation

A full 365-day live dispatcher year was still not run (environment cost). The reference-year artifact remains legacy and was not regenerated; the dedicated seed-1 operations scenario now provides year-independent evidence for the locks/deadlines/dry-run lens.

### lat.md check

```
timeout 120 lat check
```
Ran after updating `lat.md/tools.md` and `lat.md/tool-domains.md`. It reports 293 pre-existing repository-wide errors (broken links/dangling test specs elsewhere); the two edited files contain no new errors. The only link broken by the edit (`registry.ts#DRY_RUN_DOMAINS`) was repointed to its new canonical owner `input-schema-fallbacks.ts#DRY_RUN_DOMAINS`, reducing the count from 294 to 293.
