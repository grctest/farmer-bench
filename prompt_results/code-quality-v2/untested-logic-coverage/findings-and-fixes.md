# Findings and fixes — untested logic coverage (analysis only)

Severity-ranked from source and test-tree inspection on 2026-11-28. No test, spec, fixture or source file was edited; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Status | Finding |
|---|---|---|---|
| U-01 | High | Open | `cli/commands/run.ts#persistScoredRun` (`:76-140`) has no direct test; storage failure downgrades to `warn` while exiting 0 (`:316-321`). |
| U-02 | Medium | **Partially resolved** | New `crop-completion.test.ts` covers cover termination / stone-damage posting order, but no direct `applyHarvestCompletion` reference, no `@lat:`, no spec leaf. |
| U-03 | Medium | Open | `runner/dispatcher.ts#invokeToolCore` (`:915`, 663 lines) has no direct guard-order test. |
| U-04 | Low | Open | `orchestrateSeason` validates `maxParallel`/`daysPerAttempt` at `:178-186` without a direct symbol-level rejection test. |
| U-05 | Info | Open by design | Prompt-named `errorMessage`, `canonicalToolCode`, `uniform`, `runTick`, `assertSameSystemSet` are already spec-backed. |

## Previously reported, now fixed

- **U-02 (partial)** — `tests/unit/engine/crop-completion.test.ts` now exists with four fixed-seed tests including "terminates a cover crop instead of harvesting a grain lot" (`:96`) and "posts stone damage before rock repair on the seeded damage branch" (`:141`). The "crop completion has no branch tests at all" part no longer reproduces. [source-verified]

## U-01 — High — silent persistence failure

**Evidence [source-verified].** `run.ts:76-140` `persistScoredRun`: `createManagedRun`, `writeSnapshot`, `commitPhase('scored_run_completion')`, `scoreRunAtStop`, `writeRunManifest`, `writeRunArchiveManifest`, `finally close`. Invoked only for `driver === 'scripted_farm_year'` (`:305-322`); catch at `:316-321` logs `warn` without changing exit status. `grep -rl persistScoredRun tests/` → 0.

**Fix (proposed).** `tests/unit/cli` case with injected data dir asserting four artifacts on success and warn-plus-exit-0 on failure; add a spec leaf under `lat.md/tests/unit-cli.md` with one `@lat:` per test. Do not change warn semantics.

## U-02 — Medium — symbol-level gap

**Evidence [runtime-probed / source-verified].** 0 direct references to `applyHarvestCompletion`; the new sibling test file has 4 tests but 0 `@lat:` comments and no spec leaf under `lat.md/tests/unit-engine.md`.

**Fix (proposed).** Extend the file with a direct seed-`'1'` case pinning precondition, two completion paths, stone-damage outcome and posting order; add the spec leaf and backlinks.

## U-03 — Medium — dispatcher guard order

**Evidence [source-verified].** `invokeToolCore` (`:915`, 663 lines) holds guards for round budget, JSON parse, max args bytes, unknown tool + 3-strike lock, external-labor gate and `dry_run`; 0 direct test references.

**Fix (proposed).** Guard-order + idempotency-non-recharge assertions in `tests/unit/runner/`, spec leaf under `lat.md/tests/unit-runner.md`; keep existing dispatcher `@lat:` comments untouched.

## U-04 — Low — season input validation

**Evidence [source-verified].** `orchestration.ts:178-186` rejects non-safe-integer / `< 1` `maxParallel` / `daysPerAttempt` with `RangeError`; the nearest test (`tests/unit/season/orchestration-manifest.test.ts:68`) covers empty-matrix rejection, not these fields.

**Fix (proposed).** Two rejection cases in the existing season suite's `@lat:` describe block; no new spec leaf needed.

## U-05 — Info — do-not-duplicate set

**Evidence [source-verified].** `errors.test.ts:83-88`, `boundary.test.ts:154-156,325-355`, `rng.test.ts:13-46,77-95`, `tick-completeness.test.ts:20-88` cover the named symbols with backlinks. **Fix:** none.
