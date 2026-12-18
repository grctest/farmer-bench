# Findings and fixes — sharded-parity farmer

Verdict **READY-WITH-GAPS**. The harness performs a genuine two-implementation, bit-identity
comparison and that verdict gates release. The remaining defects are about *which* parity authority
is used, where it is published, and how narrow the published case is.

All findings are **source-verified**. No tests, harnesses or dispatcher probes were executed
(operator constraint); runtime behavior was not re-probed. Each finding cites a file/symbol pair
and its caller chain.

---

## M1 [Medium] `verifyNightCloseParity` is a dead, tolerance-based parity helper

- **Where:** `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity` (lines 164–175)
  and its local `pool.ts#NightCloseParity` (lines 157–162). It compares
  `checksumScalar(nightCloseSync(input).value) === checksumScalar(nightCloseShardedInline(input).value)`;
  `kernels.ts#checksumScalar:98-100` is `Number(value.toFixed(6))`.
- **Caller chain (missing):** grep of `verifyNightCloseParity` over `src/`, `scripts/`, `tests/`
  found only the definition in `pool.ts` and a mention in
  `ux_playwright/specs/extra-prompts/spatial/06-sharded-parity-farmer.e2e.ts`. No live caller. The
  docs name it as the parity helper (`lat.md/spatial-internals#Shards and reference close`: "runs
  ... and compares their checksums; it has no live caller in `engine/` or `scripts/`").
- **Why:** the function named for parity would report `identical: true` for two values differing
  below 1e-6, unlike the harness's `Object.is` bit identity (`performance.ts:556`). A future caller
  would silently weaken the guarantee.
- **Fix (exact):** in `pool.ts#verifyNightCloseParity`, replace the two `checksumScalar(...)` calls
  with `hashF32([value])` (from `kernels.ts`) and compare with `Object.is`/digest equality; then
  either call it from `performance.ts#runPerformanceProfile:550-571` as the single comparison
  authority, or delete the helper and its `NightCloseParity` interface. Do not leave it published
  and unused.

## M2 [Medium] Runner parity notice decides with a 6-dp checksum, not bit identity

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry` (lines 1517–1560).
  `bitIdentical = sync.value === sharded.value` (`:1538`), `checksumIdentical =
  checksumScalar(sync.value) === checksumScalar(sharded.value)` (`:1539-1540`), and the agent-visible
  `message` at `:1547` uses `checksumIdentical`. The comment at `:1535-1537` says the 6 dp checksum
  "is the comparison that decides parity."
- **Caller chain (live):** `cli/args.ts:150 --shard-parity` → `cli/commands/run.ts:86,189-190`
  (`strictFlags`) → `engine/facade.ts:178-179` → `engine/run-config.ts:272-273` →
  `grid-tick.ts:1586-1588` → `#shardParityNoticeForEntry` called at `:1631-1639` (appends a
  `NoticeState`).
- **Why:** the runner-facing verdict can read "parity holds" while `bitIdentical` is false — the
  opposite of the harness's bit-identity decision. It is also advisory-only: it changes no
  settlement, NAV or tool availability, so no decision can depend on it.
- **Fix (exact):** compute the message and a single `pass` field from `bitIdentical`; keep
  `checksumIdentical` in `metadata` only, explicitly labelled `tolerance6dp`. In
  `applyGridTickToState:1631-1639`, either fail a `--shard-parity` run when `bitIdentical` is false
  or rename the notice code `GRID_SHARD_PARITY_NOTICE_CODE` (`grid-tick.ts:131`) to
  `GRID_SHARD_PARITY_ADVISORY` so agents do not read it as a gate.

## M3 [Medium] Parity paths are benchmark/validity-only; a default run never exercises sharded close

- **Where:** `pool.ts#nightCloseSync:39-50`, `#nightCloseShardedInline:58-96`;
  `grid-tick.ts#applyGridTickToState:1570+` → `closeDayCell` (`:1433`) is the live Night close.
- **Caller chains (live):** validity harness `validity-gates.ts:284,372,679` → `performance.ts:548,552,585`;
  bench `scripts/bench/parallel-bench.ts:177,234,294` and `scripts/bench/parallel-workers.ts:41-42,222-223`;
  opt-in notice `grid-tick.ts:1586-1588,1631-1639`; tests under `tests/unit/`.
  No `src/farmbench/tools/**` tool and no dispatcher route reaches either path (grep of
  `workerCount|shardCount|shard_count` under `tools/` found only labour worker records).
- **Why:** the published "multi-worker parity" result is about two synthetic scalar folds, not the
  engine Night close that actually settles `q_day`. An agent's default `--seed 1` run uses neither
  path; the guarantee does not cover live settlement.
- **Fix (exact):** add a harness case in `performance.ts#runPerformanceProfile` that runs
  `applyGridTickToState` on two cloned `FarmState`s (reference vs a sharded close injection) and
  compares `stateHash`, published under a new label (e.g. `grid_live_close_parity`) with its own
  baseline. Keep the existing scalar verdict but rename its description to "synthetic night-close
  reference parity" in `lat.md/validity.md#Performance profile evidence`.

## L1 [Low] Default shard count is 1 while the result says `fallback: false`

- **Where:** `pool.ts#nightCloseShardedInline:61` (`input.shardCount ?? 1`) and `:93-94`
  (`workers: shardCount, fallback: false`).
- **Caller chain:** the harness avoids the default (`performance.ts:552-555` pass explicit counts;
  `:217` sweeps 1/2/4/8) and the notice passes `GRID_SHARD_PARITY_SHARD_COUNT = 4`
  (`grid-tick.ts:133,1533`), so no published result is affected today.
- **Why:** any other caller omitting `shardCount` would test one shard and silently leave the
  multi-worker claim untested.
- **Fix (exact):** make `shardCount` required in `NightCloseInput` (`pool.ts:27`) or add it to
  `NightCloseResult` (`pool.ts:31-35`) and publish it alongside `workers` in every harness/notice
  record.

## L2 [Low] Published bit-identity case is a single field at `layers: 1`

- **Where:** `performance.ts#syntheticNightCloseInput:489-508` (`rasters: [one 1024-value Float32Array]`,
  `layers: 1`, `fieldIds: ['field-0']`), swept at `:550-571`. The merge order fix
  `pool.ts#mergeGridPartials:104-134` and layer-stride snap `kernels.ts#gridShardSum:35` are present
  but not exercised by the published harness.
- **Why:** `referenceNightClose` accumulates cell-by-cell while the sharded path adds per-shard
  partials; float regrouping (`(a+b)+(c+d)` vs `((a+b)+c)+d`) need not be bitwise equal for general
  rasters. The verdict's "any shard count" guarantee is demonstrated on one narrow input only.
- **Fix (exact):** extend `syntheticNightCloseInput` to 2 fields and `layers: 3` (or
  `LAYER_NAMES.length = 18`, as the notice uses at `grid-tick.ts:1522-1525`) with values whose sums
  are not exactly representable, and add that case to `NIGHT_CLOSE_PARITY_SHARD_COUNTS` output. If
  it diverges, document a tolerance or change the merge to a single per-cell accumulation order.

## L3 [Low] Parity rides a timing sample instead of standing alone

- **Where:** `performance.ts:589` `rows.push({ ...gridSample, parity, parities })`; the data lives on
  `PerformanceSample` (`performance.ts#PerformanceSample:220+`), though
  `comparePerformanceProfile:766-774` reads it for the gate.
- **Why:** the verdict is real and gate-wired, but an agent must inspect a perf profile to find it;
  there is no standalone parity artifact or `PublicationGateResult` field.
- **Fix (exact):** add `readonly nightCloseParity?: NightCloseParity[]` to
  `PerformanceProfile` and populate it in `runPerformanceProfile`; surface it in
  `scripts/validity-gates.ts --collect` output beside `performanceParity` (`:694`).

## L4 [Low] Other published helpers with no live caller

- **Where / caller chains:**
  - `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM` (`:344`) — no caller in
    `src/` or `scripts/`; `lat.md/spatial-internals#Level of detail` says it "has no live caller in
    `engine/` or `scripts/`".
  - `src/farmbench/validity/performance.ts#performanceProfileGate` (`:872-881`) — no caller outside
    its own file (grep: definition + e2e spec mention only); the CLI calls
    `comparePerformanceProfile(Strict)` directly (`validity-gates.ts:285,373,680`).
  - `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup` (`:177`) — production
    callers absent; only `tests/unit/parallel-rollup-cache.test.ts:97,108` calls it.
- **Why:** the prompt requires recording published helpers with no caller (`lat.md` names each of
  these). They are advisory/dead surface; an agent may assume they are live and mis-plan.
- **Fix (exact):** wire each to its named consumer (LOD downgrade path, validity CLI gate, and the
  grid rollup reader respectively) or mark them `@intentional-unwired` / remove from the public
  barrel. Keep this lens narrow: these do not change the parity verdict.

---

## Verified working (source-verified, no defect)

- The harness compares two **real** implementations with an `Object.is` bit-identity verdict at
  1/2/4/8 shards, publishing both values, both `hashF32` digests and worker counts
  (`performance.ts:201-217,548-580`; caller `validity-gates.ts:284,372,679`).
- `referenceNightClose` is the single authority both paths rely on
  (`pool.ts#nightCloseSync:41-46`; `#nightCloseShardedInline:92` → `#recombineNightClose`;
  `kernels.ts#referenceNightClose:62-78`).
- Both close paths are pure computations that never touch run state (`pool.ts:39-96,137-155`;
  `kernels.ts:27-78`). The live Night close is `grid-tick.ts:1433`, a different function.
- The parity verdict is a genuine release gate: `validity-gates.ts:404,687` → `performanceParity.pass`
  → `scripts/release.ts:310,462`.
- `grid_night_close` is required exactly once with a baseline; an empty/truncated profile now fails
  (`performance.ts:722-757`).

## Resolved since prior audit

The prior report in this folder (dated Dec 16) is treated only as a lead. Current source (Dec 17)
shows:

- **Prior F2 (runner notice has no producer) — RESOLVED.** `--shard-parity` now flows
  `cli/args.ts:150` → `cli/commands/run.ts:189-190` → `facade.ts:178-179` → `run-config.ts:272-273`
  → `grid-tick.ts:1586-1588,1631-1639`.
- **Prior F4 (multi-field merge order) — RESOLVED in code.** `pool.ts#mergeGridPartials:104-134`
  orders grid partials by `fieldIds` index then shard number (was `mergeScalarPartials`). Published
  harness still uses one field (see L2), so the fix is untested by the verdict.
- **Layer-alignment lead H1 from the e2e spec — RESOLVED.** `kernels.ts#gridShardSum:35` snaps shard
  start up to the layer stride; every cell base is visited exactly once at any shard count.
- **Empty-profile gap — RESOLVED.** `performance.ts#requiredProfileFailures:738-757` makes missing,
  duplicate or unbaselined required labels fail.
- **Still open from prior audit:** F1 → now M1 (helper still dead and tolerance-based); F3 → now
  L1 (default still `?? 1`); F5 → now L3 (parity still on a timing sample).
