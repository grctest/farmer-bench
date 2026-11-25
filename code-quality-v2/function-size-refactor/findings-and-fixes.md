# Findings and fixes — function-size refactor (v2, analysis only)

Severity-ranked findings from a **fresh, source-verified, read-only audit** of FarmBench against `code-quality-prompts/06-function-size-refactor.md`. Every cited symbol was opened in source and measured with the same TypeScript AST rule the gate uses. Every "Fix" is a **text-only proposal** for a later, separately authorized implementation pass — no source, test, config, `lat.md/`, README, generated file, or cache was edited. No live model provider was invoked.

Design anchors: `lat.md/testing.md#Architecture and size gates`, `lat.md/scripts-and-tooling.md#Verification scripts`, `lat.md/design-decisions.md#Determinism first` / `#Immutable state` / `#Hash order` / `#Comparability contracts`, `lat.md/simulation.md#Tick ordering` / `#Determinism`.

**There are no Critical in-scope findings**: the size rule is satisfied today (`OVER_800=0`). The ranking reflects distance to the blocking gate and risk that extraction will silently change behavior. Out-of-scope blockers are listed separately.

## Summary table — in-scope

| ID | Severity | Finding | Steps |
|---|---|---|---|
| F-01 | **High** | `src/farmbench/tools/registry/storage.ts#invoke` is still a single 791-line closure, 9 lines from the 800-line hard gate. No extraction was implemented. | 1,2,3 |
| F-02 | **High** | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` grew to 785 (prior 765): 15 lines of headroom, second-closest to the gate. | 1,2,3 |
| F-03 | **High** | `src/farmbench/engine/bees.ts#createApiarySystem` is 781 lines and contains **three** RNG draws (`:814`, `:883`, `:1220`); the prior audit accounted for none of them. Naive extraction breaks seed identity. | 2,3,4 |
| F-04 | **Medium** | `src/farmbench/runner/scripted.ts#runScriptedFarmYears` (773) newly surfaces as the third-largest function; tool-call order pins the reference hash. | 1,2,3,4 |
| F-05 | **Medium** | `src/farmbench/runner/dispatcher.ts#invokeToolCore` grew 570 → 648 and gained a sixth guard (`EXTERNAL_LABOR_DISABLED`, `:967-979`) not covered by the prior proposal. | 2,3,4 |
| F-06 | **Medium** | Reporting/tool pressure drifted upward: `sellLivestockProduct` 751 → 772, `buildObservationContext` 747 → 758, `buildObservation` 190 → 224; `runProviderDay` (660) newly surfaced. | 1,2,3 |
| F-07 | **Medium** | "Findings were fixed" is not borne out: all 19 helper names proposed previously have **0 occurrences** in `src/`; tree grew 574 → 595 files / 8,834 → 9,515 functions. | 1,3,5 |
| F-08 | **Low** | Test coverage gaps: no `tests/**/*storage*.ts` file, no spec for the size gate, `observe-views.ts` has no `@lat:` comment. | 5 |
| F-09 | **Low** | Gate configuration is partly vestigial: empty `EXCEPTIONS`/`FILE_EXCEPTIONS`, shared `<anonymous>` key, in-body comments consume headroom. | 1,3 |
| F-10 | **Info** | Prompt's named targets remain small (`runTick` 27, `endPhase` 57, `scoreFarmRun` 37, `invokeTool` 23); treat as do-not-refactor reference points, not extraction targets. | 1,2,6 |

Out-of-scope blockers: **B-01** (EIO filesystem), **B-02** (git ownership), **B-03** (lat check), **B-04** (tmpfs full), **B-05** (golden/reference regenerated with documented comparability).

---

## F-01 — High — storage `invoke` remains 9 lines from a blocking gate

**Evidence.** `scripts/check-function-length.ts:5` sets `MAX_FUNCTION_LINES = 800`, `:6`/`:9` declare empty exception maps, `:27-29` measures `end - start + 1` from `getStart()`/`getEnd()`. AST-equivalent scan: `791  src/farmbench/tools/registry/storage.ts  <anonymous>  237-1027`; `OVER_800=0`, next closest 785. Verified branch lines: `prep_bin :240`, `enter_bin :382`, `dry_batch|dry :395`, `aerate :629`, `move :659`, default estimate through `:1026`. `package.json:15` chains `function-size` into `check`, so one modest feature in any branch turns the gate red. `// @lat:` at `storage.ts:225`.

**Fix (proposed).** Keep `invoke` at `:237-1027` as a thin dispatcher and extract named module-private helpers, preserving branch order and every early-return shape:

```
before: invoke = (state, args, context) => { /* 791 lines, 5 inline branches */ }
after:  invoke = (state, args, context) => {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'estimate';
  if (action === 'prep_bin') return prepGrainBin(state, input, context);
  if (action === 'enter_bin') return enterGrainBin(state, input);
  if (action === 'dry_batch' || action === 'dry') return dryGrainBatch(state, input, context);
  if (action === 'aerate') return aerateStoredGrain(state, input, context);
  if (action === 'move') return moveStoredGrain(state, input, context);
  return estimateGrainStorage(state, input, context);
}
```

- `prepGrainBin` (`:240-381`) keeps guard order `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS`/`NO_OPERATOR`, the single `postLedgerEntry` pair, and the `structures.map` stamping `lastBinPrepYearIndex`.
- `dryGrainBatch` (`:395-628`) keeps `CAPACITY_EXCEEDED` reconciliation and ledger posting order.
- `estimateGrainStorage` (default through `:1026`) keeps `estimateDrying`, `safeStorageMoisture`, `bushelStorageCapacityBu` reduce, `grainHandlingProfile` redirect, and conditional spreads at `:1015` / `:1016-1024` verbatim (key presence is a provider contract; `lat.md/design-decisions.md#Hash order`).
- Add no exception to the gate. Validate with fixed-seed result-code and key-presence tests (F-08).

## F-02 — High — planting work-order handler grew to 785 lines

**Evidence.** Current scan `785  .../registry-work-order-planting.ts  createPlantingWorkOrder  189-973` vs prior report's 765 (`174-938`): **+20** lines. Verified early returns at `:198-249` (`UNKNOWN_FIELD`, `PRECONDITION_FAILED`, `UNKNOWN_CROP`, `UNSUPPORTED_CROP`, `UNPRICED_CROP`), transactional comment at `:372-373`, rejection-leak comment at `:852`, backlink at `:187` → `[[tool-domains#Tool domains#Work-order tools]]`. Only 15 lines of headroom remain.

**Fix (proposed).**
```
before: createPlantingWorkOrder(state, args, context?) { /* 785 lines: validate + plan + commit */ }
after:  const v = validatePlantingInputs(state, input, context);   // :189-249+, early returns
        if (v.kind === 'reject') return v.result;
        const plan = derivePlantingPlan(state, v.field, v.crop, input); // :250-371, pure
        return assemblePlantingCommit(state, plan, v.flagged);     // :372-973, ledger/notices
```
Keep the "rejected proposal must not leak `flagged`" invariant at `:852` and all result codes. Do not touch the rotation helper ending at `:185` or the `@lat:` at `:187`.

## F-03 — High — three unaccounted RNG draws in the apiary system

**Evidence.** `grep -n "uniform("` output:
```
src/farmbench/engine/bees.ts:814:          uniform(   // queen_failure, entry.colony.id, days 1/120/240 morning
src/farmbench/engine/bees.ts:883:          uniform(   // spray_drift, entry.colony.id
src/farmbench/engine/bees.ts:1220:            uniform( // winter_loss, entry.colony.id, inside apiary.filter
```
plus `livestock-tick.ts:625` (`'health'`, `herd.id`). `createApiarySystem` is `708-1488` (781) with inner `run` `719-1486` (768). `lat.md/design-decisions.md#Determinism first` states draws are addressed by seed/stream/day/phase/index; golden hashes pin whole-run identity (`lat.md/testing.md#Golden runs`). The prior audit's F-03 mentioned only the livestock draw and gave a stale line (643 → now 625).

**Fix (proposed).** Extract `advanceOneColony(entry, deps, acc)` carrying the three draws **in place**, with an explicit immutable draw-address object (`seed`, `'apiary'`, `completedClock.day`, `yearIndex`, `phase`, coordinate string, `entry.colony.id`, index `0`). Do not hoist draws, reorder the per-colony loop, replace `rngPhaseCoordinate`, or convert `apiary.filter` at `:1210-1233` to a different fold (its `removedColonyIds` set at `:1234-1238` depends on survivor identity). Add fixed-seed (`--seed 1`) queen/drift/winter and terminal-hash assertions.

## F-04 — Medium — scripted driver newly surfaces as third-largest function

**Evidence.** `773  src/farmbench/runner/scripted.ts  runScriptedFarmYears  167-939`; not present in the prior report's offender list. Milestones verified: `createRun :184`, `transformState :198-201`, `createSession :202`, `invoke :210-213`, `prelude :214-216`, year loop `:255`, day loop `:292`, reporting `:880-939`, non-enumerable `finalState :934-937`. `README.md:5` states this driver is deterministic, not an AI evaluation.

**Fix (proposed).**
```
after: const session = createScriptedSession(seed, years, options, prelude);  // :181-216
       runScriptedYearLoop(session, rotation, options);                      // :255-879, tool order frozen
       return buildScriptedRunResult(session, run, seed, counters);          // :880-939
```
Keep `scoreFarmRun` at `:907`, `stateHash` at `:908`, result key order `:909-933`, and `Object.defineProperty(result, 'finalState', { enumerable: false })` at `:934-937` unchanged. Backlink `scripted.ts:122` stays on the wrapper.

## F-05 — Medium — dispatcher guards drifted since the prior proposal

**Evidence.** `invokeToolCore` `881-1528` = **648** lines vs prior 570 (`881-1450`). Current guard order verified: round budget `:890-903`, JSON `:905-920`, `MAX_ARGS_BYTES :921-934`, unknown tool + 3-strike lock `:936-964` (`failureCounts.set` `:955`, `LIMIT_REACHED` `:940-953`), **external-labor gate `:967-979` (new)**, `dry_run :980-…`. Prior F-05 proposed `preflightInvocation`/`rejectWithIdempotency` but enumerated only five guards and no external-labor branch. `simulation.md#Phase clock` cites `invokeToolCore` as the phase-boundary enforcer.

**Fix (proposed).** Implement `preflightInvocation(session, name, args, callId, countRound)` with the **six** guards in the order above, returning `{kind:'reject'; result} | {kind:'continue'; argsText; tool; rejectionRead}`. Centralize the repeated `session.idempotency.set(callId, result)` tail in `rejectWithIdempotency(...)`, preserving `chargeRound`/`readOnly` flags. Keep handler call, transcript, and bound-result tail at their current positions. Add guard-order tests including the external-labor branch.

## F-06 — Medium — reporting/tool pressure is drifting upward

**Evidence.** Deltas vs prior report: `sellLivestockProduct` 751 → **772** (`registry-livestock-sales.ts:190-961`); `buildObservationContext` 747 → **758** (`observe-views.ts:909-1666`); `buildObservation` 190 → **224** (`observe.ts:1179-1402`); newly listed `runProviderDay` **660** (`providers/session.ts:325-984`), `openRunStore` **522** (`persistence/run-store.ts:284-805`). `buildObservationContext` begins with a fixed derivation order (`:915-928`) and conditional spreads (`:933`, `:937`). Source `@lat:` count for `observe-views.ts` is 0.

**Fix (proposed).** Split `sellLivestockProduct` into an ordered action table (it already has outside switches at `:76-105`, `:980-997`, `:997-1026` to mirror). Extract `buildExternalitiesSlice` and `buildWeatherSlice` from `buildObservationContext`, returning plain objects with identical conditional spreads; keep assignment order and never add a locale `sort()` (use `compareCodeUnits` per `design-decisions.md#Hash order`). Treat `runProviderDay`/`openRunStore` as follow-on candidates only after a dedicated seam read; keep provider-free verification.

## F-07 — Medium — prior "fixed" claim not reflected in source

**Evidence.**
```
for n in validateBinPrep prepBin enterBin dryBatch aerateGrain moveGrain estimateStorage \
         resolveAgronomyInputs advanceOneField applyCropStressAndKillGates commitZoneAdvance \
         postBurstPipeRepairs applyGridTickAtAgronomyTail resolveFoxRaid \
         applyDairyLactationNight preflightInvocation rejectWithIdempotency \
         buildExternalitiesSlice buildWeatherSlice; do grep -rl -w "$n" src | wc -l; done
# every line: 0
```
AST scan counts also drifted: prior 574 files / 8,834 functions → current 595 / 9,515. Several functions grew (F-02, F-05, F-06) while two shrank (`createAgronomySystem` 783 → 744, `advanceHerdForTick` 783 → 704).

**Fix (proposed).** Treat prior work as a proposal set, not an implemented baseline. Re-verify every prior target against current line numbers before implementing (this report supplies current numbers). Do not assume helper names are reserved or that tests exist for them.

## F-08 — Low — test/backlink coverage gaps

**Evidence.** `glob tests/**/*storage*.ts` → "No files found"; `tests/unit/tools/storage.test.ts` does not exist. `lat.md/tests/unit-scripts.md` has no spec for `scripts/check-function-length.ts`. `observe-views.ts` `grep -c '@lat:'` → 0. Existing backlinks verified (e.g. `tests/unit/engine/bees.test.ts:25`, `tests/unit/runner/dispatcher.test.ts:20`, `tests/unit/runner/scripted.test.ts:9`, `tests/unit/providers/session-day-loop.test.ts:29`, `tests/unit/persistence/run-store.test.ts:28`).

**Fix (proposed).** When implementing, extend existing backlinked suites rather than free-floating tests; if a new suite is needed (storage), add a leaf spec with a one-sentence description under the appropriate `lat.md/tests/**` file and exactly one `// @lat:` comment per test. Pin the gate's measurement rule with one leaf spec + one code mention if desired. Keep `require-code-mention: true` satisfied; no duplicate refs.

## F-09 — Low — gate configuration/counting details

**Evidence.** `check-function-length.ts:6`/`:9` empty maps, `:34` key `${file}:${name}` (two anonymous arrows in one file share `<anonymous>` but are measured separately), `:27` starts at `node.getStart()` (leading JSDoc excluded), `:29` counts in-body comments. The scan reports e.g. two `<anonymous>` entries in `bees.ts` (781/768) and three in `agronomy.ts` (744/736/620).

**Fix (proposed).** Keep extracted helpers named; put rationale in leading JSDoc rather than in-body comments when budgeting headroom; do not populate either exception map. No change to the gate script is proposed.

## F-10 — Info — do-not-refactor reference points

**Evidence.** Measured: `runTick` 27 (`tick.ts:80-106`), `endPhase` 57 (`facade.ts:252-308`), `scoreFarmRun` 37 (`scoring.ts:718-754`), `invokeTool` 23 (`dispatcher.ts:798-820`), `createStandardSystems` 56 (`systems.ts:157-212`), `validateSystemOrder` 20 / `assertSameSystemSet` 15 (`tick.ts:130-149`, `:113-127`). They own canonical order and dual-basis scoring (`design-decisions.md#Comparability contracts`, `#Gameability resistance`).

**Fix (proposed).** None in this pass. Redirect extraction effort to F-01/F-02/F-03/F-04/F-05. The only genuinely large function behind the spec's `invokeTool` target is `invokeToolCore` (F-05).

---

# Out-of-scope blockers (not findings against the code)

## B-01 — Critical (environment) — EIO filesystem instability blocks canonical validation

`bun run function-size` failed 70+ times; `bun run golden` and `bun run reference:check` (60 attempts) failed with `EIO reading` on `typescript.js`, test files, and random source files (`scoring.ts`, `ecosystem-markets.ts`). `bun run check` also hit `EIO`/script-resolution failures. Example:
```
error: EIO reading "/workspace/farmer-bench/node_modules/typescript/lib/typescript.js"
EIO: i/o error, open 'src/farmbench/validity', code: "EIO",
      at /workspace/farmer-bench/scripts/check-function-length.ts:11:47
```
**No fix proposed** (do not modify repo state to make a check pass). Use the AST-equivalent scan result (`OVER_800=0`) as the size evidence and re-run canonical gates from a stable filesystem.

## B-02 — High (environment) — git dubious ownership

`git status`/`git log`/`check-file-length` all fail:
```
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception ... git config --global --add safe.directory /workspace/farmer-bench
  at /workspace/farmer-bench/scripts/check-file-length.ts:32:18
```
History could not be inspected. **No git config change was made**; the operator must decide whether to mark the worktree trusted.

## B-03 — Low (environment) — `lat check` unavailable

`lat` CLI not on PATH (`lat: command not found`), no `lat` binary under `node_modules/.bin`; the dedicated tool reports `Check failed`. No `lat.md/` file was changed by this audit, so there is no new content to validate.

## B-04 — Info (environment) — `/tmp` tmpfs full

`tmpfs 200M 200M 0 100% /tmp` (shared with other work). One temp-file redirect failed with `printf: write error: No space left on device`; the scan was re-run via pipe. No repo effect.

## B-05 — Info (context) — golden/reference artifacts already regenerated

`tests/golden/noop-run-hashes-00{1..4}.json` and `noop-run.json` have mtime `2026-11-24 19:20:44`; `CHANGELOG.md:3-8` documents the Unreleased comparability impact and sanctioned regeneration. This is not a function-size regression and is left to the determinism/golden owners.

---

## Recommended implementation order (future, separately authorized request)

1. **F-01** — split `storage.ts#invoke` (9-line headroom, clean branches).
2. **F-02** — split `createPlantingWorkOrder` (15-line headroom, grown +20).
3. **F-03** — split `createApiarySystem` with the three draw sites pinned; verify with `--seed 1`.
4. **F-04 + F-05** — scripted driver result/reporting split and dispatcher six-guard preflight.
5. **F-06 + F-08** — reporting/tool action tables plus test/spec coverage, in the same pass as each extraction.
6. **F-07 + F-09 + F-10** — keep re-verifying current line numbers, named helpers, and do-not-refactor reference points. Leave B-01/B-02/B-03 to the operator/environment owners.
