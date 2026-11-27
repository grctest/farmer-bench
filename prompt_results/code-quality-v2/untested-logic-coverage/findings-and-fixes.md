# Findings and fixes — untested logic coverage (analysis only)

Severity-ranked from source and test-tree inspection on 2026-11-27. No test, spec, fixture or source file was edited; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Finding |
|---|---|---|
| U-01 | High | `cli/commands/run.ts#persistScoredRun` (:76-140) has no direct test; it writes snapshot/score/manifest/archive and downgrades storage failure to a `warn` while returning exit 0 (:316-321). |
| U-02 | High | `engine/crop-completion.ts#applyHarvestCompletion` (:1438, 1,193 lines) has no direct test despite a cover-termination branch, a `stones.damage` draw (:2448) and three ordered ledger postings (:2462/:2494/:2515). |
| U-03 | Medium | `runner/dispatcher.ts#invokeToolCore` (:915, 663 lines) has no direct guard-order test; its six-guard sequence includes the external-labor gate. |
| U-04 | Low | `season/orchestration.ts#orchestrateSeason` (:177) validates `maxParallel`/`daysPerAttempt` at :178-186 without a direct symbol-level test. |
| U-05 | Info | Prompt-named `errorMessage`, `canonicalToolCode`, `uniform`, `runTick`, `assertSameSystemSet` are already spec-backed; adding tests would duplicate existing assertions. |

## U-01 — High — silent scored-run persistence failure

**Evidence (source-verified).** `src/farmbench/cli/commands/run.ts:76-140` `persistScoredRun`: `createManagedRun`, `writeSnapshot`, `commitPhase` with kind `scored_run_completion`, `scoreRunAtStop`, `writeRunManifest`, `writeRunArchiveManifest`, `finally close`. At :305-322 it is invoked only for `scripted_farm_year`; the catch at :316-321 logs `warn: scored run persistence failed: …` and does not change the printed envelope or exit code. `grep -rl persistScoredRun tests/` → no results.

**Fix (proposed).** Add a `tests/unit/cli` case with an injected data dir asserting (a) the four artifacts are written on success and (b) a storage failure produces the `warn` text while the command still exits 0. Add a spec leaf under `lat.md/tests/unit-cli.md` and one `// @lat:` at each test. Do not change the warn semantics — the test pins them.

## U-02 — High — largest function untested at branch level

**Evidence.** `applyHarvestCompletion` is the largest function in the tree (1,193 lines). Direct test reference: none. Branches: cover termination via `cover_mix` / null yield+price; `uniform(..., 'stones.damage', …)` at :2448; `postLedgerEntry` at :2462, :2494, :2515; conditional spreads at :1745 and :2318.

**Fix (proposed).** New `tests/unit/engine/crop-completion.test.ts` with fixed seed `'1'`, asserting the `TypeError` precondition, the two completion paths, stone-damage outcome and posting order. Add a spec leaf under `lat.md/tests/unit-engine.md` with one code mention per case. Do not touch `tests/golden/**`.

## U-03 — Medium — dispatcher guard order

**Evidence.** `invokeToolCore` (:915) contains the ordered guards for round budget, JSON parse, max args bytes, unknown tool + 3-strike lock (`LIMIT_REACHED`), external-labor gate and `dry_run`. No direct reference in `tests/`.

**Fix (proposed).** Add guard-order assertions in `tests/unit/runner/`, including idempotency-cache non-recharge, with spec leaf under `lat.md/tests/unit-runner.md`. Keep existing dispatcher `@lat:` comments untouched.

## U-04 — Low — season input validation

**Evidence.** `orchestrateSeason` at :178-186 rejects non-safe-integer or `< 1` `maxParallel` / `daysPerAttempt` with `RangeError` before resolving adapters. No direct symbol-level test found.

**Fix (proposed).** Extend the existing season unit suite with two rejection cases under its current `@lat:` describe block; no new spec leaf needed if the block already covers orchestration validation.

## U-05 — Info — do-not-duplicate set

**Evidence.** `tests/unit/core/errors.test.ts:83-88` covers `errorMessage(null/undefined/42/'plain')`; `tests/unit/tools/boundary.test.ts:154-156,325-355` covers `canonicalToolCode` aliases; `tests/unit/core/rng.test.ts:13-46,77-95` covers `uniform` addressing and invalid inputs; `tests/unit/engine/tick-completeness.test.ts:20-88` covers `runTick`/`assertSameSystemSet`. All carry `@lat:` backlinks.

**Fix.** None. Preserve these tests and their backlinks; do not loosen or delete any assertion.

## Blockers

- **B-01:** `bun` missing → `bun test`, `bun run test:coverage`, `bun run types`, `bun run check` not executed. No coverage percentage or runtime result is claimed.
- **B-02:** no repository file was edited; all proposals are text-only.
