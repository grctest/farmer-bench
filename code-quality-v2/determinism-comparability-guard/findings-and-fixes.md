# Findings and fixes — determinism and comparability guard

Severity-ranked findings from a **read-only, source-verified** audit against the goal: *the same seed must produce identical dated occurrences and an identical canonical hash on every replay*. Every claim is tied to a current-source `file:line` citation. **No repository file was changed.** Every "Fix" below is a text-only proposal for a later, explicitly authorized implementation pass. Command-based validation was intentionally skipped per operator instruction (see [step-6](step-6-validation.md)).

## Summary table (in scope)

| ID | Severity | Finding | Key evidence |
|---|---|---|---|
| H-1 | **High** | Deterministic CLI drivers are not reproducible by default: `FARMBENCH_SEED_MODE` defaults to `random`, so two runs without `--seed` use different seeds. | `settings.ts:150`, `:76-81`; `cli/commands/run.ts:247-248` |
| M-1 | **Medium** | `manage_work_windows:enable` caches day-1 smoke/lightning flags from the constant seed `'farmbench'`, not the run seed. | `tools/registry/work-windows.ts:32-37`; `work-windows.ts:83-96`; `weather.ts:956-961`; `labor-system.ts:559` |
| M-2 | **Medium** | Parallel Night-close parity is not bit-exact: reference accumulates in raster-array order, sharded path in sorted-key order; the parity test compares only 6-decimal checksums. | `parallel/kernels.ts:60-76`, `:94-97`; `parallel/pool.ts:89-114`; `parallel/shards.ts:108-131`; `parallel-determinism.test.ts:52-65` |
| L-1 | **Low** | `recombineNightClose` classifies grid vs herd partials by string prefix, so a field id matching the herd id is silently misbucketed. | `parallel/pool.ts:103-108`; `parallel/shards.ts:67`, `:98` |
| L-2 | **Low** | `createRun({seed, difficulty:'standard'})` still stamps `runConfig` and hashes differently from the canonical default, despite being semantically standard. | `facade.ts:152-155`; `run-config.ts:307-324`; `p0-canonical-persistence.test.ts:73-81` |
| L-3 | **Low** | Missing-seed boundaries silently fall back to `'farmbench'`, so direct engine/tool calls without a seed produce seed-independent draws. | `system-seed.ts:2-4`; `dispatcher.ts:553`, `:1373`; `tools/livestock/registry-livestock-depth.ts:315` |
| L-4 | **Low** | `climate` stream is registered but never used as a draw stream; climate draws use `weather` with `climate-regime`/`climate-severity` phases. | `rng.ts:33`; `weather.ts:724`, `:867` |
| L-5 | **Low** | Opening `stoneLoad` is derived from a hardcoded `'farmbench'` seed, so this opening attribute is identical across all seeds. | `scenario.ts:442-445` |
| L-6 | **Low** | No test compares dated occurrences (weather/buyers/events per day) between two same-seed runs; golden hashes pin whole-run identity only. | `tests/golden/noop-run.test.ts:38-71`; `tests/unit/rng-isolation.test.ts:12-81` |
| I-1 | **Info** | Stale, draw-bearing duplicate `engine/agronomy.ts.new` is allowlisted by the architecture gate and can never fail a check. | `scripts/check-architecture.ts:118-124` |
| I-2 | **Info** | Verified-correct core contract (streams, framing, caches, canonical sorting, system order, ruleset gating) — no fix. | `rng.ts:7-213`; `canonical.ts:37-181`; `tick.ts:26-149` |
| I-3 | **Info** | Prior audit's High finding (two "standard" identities) is fixed and guarded — no fix. | `facade.ts:108`; `p0-canonical-persistence.test.ts:73-81` |

---

## H-1 — High — deterministic drivers are not reproducible by default

- **Evidence:** `src/farmbench/settings.ts:150` sets `seedMode: raw.seedMode ?? 'random'`; `src/farmbench/settings.ts:76-81` (`resolveSeed`) returns `randomUUID()` whenever the mode is not `fixed` (the `'1'` fallback applies only in `fixed` mode). `src/farmbench/cli/commands/run.ts:247-248` uses `(parsed['seed'] as string | undefined) ?? resolveSeed(settings, '1')` for both `noop_loop` and `scripted_farm_year` (`:279-317`). `README.md:27` publishes `FARMBENCH_SEED_MODE | random` without warning that an unseeded run is unreproducible. The RNG/ordering machinery is sound, so when `--seed` is supplied replay is exact (step 3); when it is omitted there is no shared seed to replay.
- **Effect:** two invocations of the documented `farmbench run` / `farmbench run --driver scripted_farm_year` without `--seed` generate different worlds, so score differences are confounded by hidden nondeterminism — precisely what this guard protects against.
- **Fix (proposed, text only):** choose one policy and enforce it in `runRunCommand`:
  - **Option A (pin, preferred, behavior change):** for `driver !== 'ai'` and `parsed['seed'] === undefined`, pin the canonical seed.
    - Before (`cli/commands/run.ts:247-248`): `const seed = (parsed['seed'] as string | undefined) ?? resolveSeed(settings, '1');`
    - After: `const seed = (parsed['seed'] as string | undefined) ?? (driver === 'ai' ? resolveSeed(settings, '1') : '1');` plus an informational log line (`logger.log('info','deterministic seed pinned',{seed})`).
  - **Option B (fail closed):** if `driver !== 'ai'` and no `--seed` and `settings.seedMode !== 'fixed'`, write an error "`--seed` is required for deterministic drivers (or set FARMBENCH_SEED_MODE=fixed)`" and return exit code 2.
  - Add a test beside `tests/unit/cli.test.ts` asserting two unseeded deterministic-driver invocations produce identical hashes; update `README.md:27` and `README.md:36-48` to state the reproducibility requirement. No calibrated value or draw order changes.

## M-1 — Medium — work-window tool seeds day-1 flags with the constant `'farmbench'`

- **Evidence:** `src/farmbench/tools/registry/work-windows.ts:32-37`: `case 'enable': return { state: enableWorkWindows(state), ... }`. `src/farmbench/engine/work-windows.ts:83-96`: `enableWorkWindows(state, seed = 'farmbench')`, caching `workWindowForDay(seed, state.clock.yearIndex, state.clock.day)` at `:93`. The climate tick only enables the seam when absent (`src/farmbench/engine/weather.ts:956-961`), so an agent calling `manage_work_windows:enable` on the opening state wins; the Night pass later refreshes with the real run seed (`src/farmbench/engine/labor-system.ts:559`, called at `:992-994`). The opening state has no work-window seam, and `runTick` advances morning→afternoon while keeping `day === 1` (`src/farmbench/engine/clock.ts:118-124`), so the agent can act before the climate tick. The cached flags gate spray/harvest/outdoor work (`work-windows.ts:121-176`) and emit alerts (`:203-239`).
- **Effect:** for day 1, smoke/lightning flags are identical for *all* seeds and differ from what the run seed produces; the same seed yields different flags depending on whether the agent called `enable` before the first tick. This violates the dated-occurrence guarantee for a seed-addressed domain (`weather.ops`, `rng.ts:84`).
- **Fix (proposed, text only):** thread the dispatcher seed into the tool and reject a missing seed at that boundary. Other tools already receive `context` with `seed` (`src/farmbench/runner/dispatcher.ts:553`, `:1373`; compare `src/farmbench/tools/registry/market-rhythm.ts:38`).
  - Before (`tools/registry/work-windows.ts:28-37`): `invoke: (state, args) => { ... case 'enable': return { state: enableWorkWindows(state), ... }; }`
  - After: `invoke: (state, args, context) => { ... case 'enable': { const seed = context?.seed; if (seed === undefined) return { state, code: 'VALIDATION_ERROR', data: { reason: 'seed-required' } }; return { state: enableWorkWindows(state, seed), code: 'OK', data: { enabled: true } }; } }`
  - Also change the default parameter at `work-windows.ts:85` from `seed = 'farmbench'` to a required `seed: string` (this touches direct callers/tests such as `tests/unit/engine/work-windows.test.ts:55`, which must pass a seed). Add a test that two seeds produce different `workWindowForDay(seed, 0, 1)` values and that the tool's `enable` result equals `enableWorkWindows(state, runSeed)`. This changes day-1 flags for seeded runs, so a golden-hash review with `Golden-Update: true` and a `Comparability:` changelog note (`README.md:50`) is required before merging.

## M-2 — Medium — parallel Night-close parity is not proven bit-exact

- **Evidence:** `src/farmbench/engine/spatial/parallel/kernels.ts:60-76` (`referenceNightClose`) accumulates field sums as `for (const raster of rasters) acc += gridShardSum(...)` — i.e. in raster-array order. The sharded path builds per-shard partials and folds them in sorted-key order via `sortByKey`/`mergeScalarPartials` (`src/farmbench/engine/spatial/parallel/shards.ts:108-131`, `src/farmbench/engine/spatial/parallel/pool.ts:89-114`, `:103-110`). The threaded runner shares `recombineNightClose` (`scripts/bench/parallel-workers.ts:77-82`, `:280-293`). If `input.fieldIds` lexicographic order differs from the raster array order (`pool.ts:54-57`), floating-point addition order differs and results can diverge by ULPs. The parity test compares only `checksumScalar` at 6 decimals (`kernels.ts:94-97`, `tests/unit/parallel-determinism.test.ts:52-65`) and uses implicit ids `field-0`, `field-1` whose sorted order equals array order (`parallel-determinism.test.ts:22-48`).
- **Effect:** the documented "bit-identical across worker counts" claim (`pool.ts:3-13`, `lat.md/spatial-realism.md#Parallel determinism and caching`) is unverified for realistic field ids and could mask a worker-count-dependent hash in realism runs.
- **Fix (proposed, text only):** make both paths reduce in the same order and assert exact equality.
  - Before (`kernels.ts:60-76`): reference iterates `rasters` directly in array order; sharded path sorts by key (`shards.ts:112-118`).
  - After: add an optional `fieldIds?: readonly string[]` parameter to `referenceNightClose` and sort the `(fieldId, sum)` pairs by the same canonical key used in `planGridShards` (`shards.ts:67`) before accumulating; thread `input.fieldIds` through `nightCloseSync` (`pool.ts:41-51`).
  - Before (`parallel-determinism.test.ts:57`): `expect(checksumScalar(inline)).toBe(checksumScalar(ref));`
  - After: `expect(inline).toBe(ref);` (exact double equality) for all worker counts, plus a fixture whose `fieldIds` are deliberately out of lexicographic order (e.g. `['field-z', 'field-a']`) and a `herdId` that collides with a field id to cover L-1. If the harness must keep a rounded display value, keep it in addition to, not instead of, the exact assertion. If results change after the fix, treat as a physics-order change requiring golden/rebaseline review.

## L-1 — Low — grid/herd partial misclassification by key prefix

- **Evidence:** `src/farmbench/engine/spatial/parallel/pool.ts:103-108` splits partials with `!partial.key.startsWith(`${herdId}:`)` (grid) vs `startsWith(`${herdId}:`)` (herd). Grid keys are `${fieldId}:${paddedChunkId}` (`shards.ts:67`), herd keys `${herdId}:${paddedStart}` (`shards.ts:98`).
- **Effect:** a grid partial whose `fieldId` equals `herdId` (default `'herd-0'` at `pool.ts:64`, `:102`) is counted as a herd partial, so `recombineNightClose` silently drops that field from the grid average and adds it to the herd average. No test covers explicit colliding ids.
- **Fix (proposed, text only):** namespace by kind.
  - Before: grid `${fieldId}:${chunkId}` (`shards.ts:67`), herd `${herdId}:${start}` (`shards.ts:98`); split on `${herdId}:` (`pool.ts:104-108`).
  - After: grid `grid:${fieldId}:${paddedChunkId}` and herd `herd:${herdId}:${paddedStart}`, and split on `key.startsWith('herd:')`; update the same key construction in `scripts/bench/parallel-workers.ts:48-75`, `:247-278` so all paths share the classification. Add a fixture with a field id equal to `herdId` to `parallel-determinism.test.ts`.

## L-2 — Low — explicit canonical `difficulty` still stamps `runConfig`

- **Evidence:** `src/farmbench/engine/facade.ts:152-155`: `if (config !== undefined && (!isCanonicalStandardConfig(config) || options.difficulty !== undefined)) state = applyRunConfigToState(state, config, catalog);`. `src/farmbench/engine/run-config.ts:307-324` (`isCanonicalStandardConfig`) already recognises difficulty `standard` + observability `full` + spatial/herd defaults as canonical. `applyRunConfigToState` writes `runConfig: config` (`run-config.ts:358-421`, `:419`), which changes canonical state hash. The fixed `rulesetId:'standard'` case is guarded by `facade.ts:108` and `tests/unit/p0-canonical-persistence.test.ts:73-81`; difficulty has no equivalent guard.
- **Effect:** `createRun({seed, difficulty:'standard'})` differs in hash from `createRun({seed})` even though it selects the same tier — a narrow recurrence of the prior "two canonical standard identities" problem for programmatic callers (no `--difficulty` CLI flag exists in `src/farmbench/cli/commands/run.ts:15-80`).
- **Fix (proposed, text only):** make the gate depend solely on canonicality.
  - Before (`facade.ts:151-156`): `if (config !== undefined && (!isCanonicalStandardConfig(config) || options.difficulty !== undefined)) { state = applyRunConfigToState(state, config, catalog); }`
  - After: `if (config !== undefined && !isCanonicalStandardConfig(config)) { state = applyRunConfigToState(state, config, catalog); }`
  - Confirm callers that intentionally stamp difficulty provenance do so explicitly via `runConfig`/provenance helpers (`src/farmbench/runner/run-provenance.ts`, used at `cli/commands/run.ts:259-264`). Add a parity test next to `p0-canonical-persistence.test.ts:73-81` for `difficulty:'standard'` and `observability:'full'`. If any published hash changes, regenerate goldens with the required trailer.

## L-3 — Low — silent `'farmbench'` seed fallbacks at boundaries

- **Evidence:** `src/farmbench/engine/system-seed.ts:2-4`: `return context.seed ?? 'farmbench';`. `runTick`'s context type makes `seed` optional (`src/farmbench/engine/tick.ts:49-53`), and many tool handlers repeat the fallback (e.g. `src/farmbench/tools/livestock/registry-livestock-depth.ts:315`, `src/farmbench/tools/registry/wildlife.ts:41`, `src/farmbench/engine/crop-operations.ts:1004`). Production paths do thread the seed (`src/farmbench/runner/dispatcher.ts:553`, `:1373`; `facade.ts:301`), so this is a boundary-hardening gap.
- **Effect:** any direct engine/tool call or test that omits the seed silently draws from a constant seed, so different "runs" share identical outcomes and the omission is invisible.
- **Fix (proposed, text only):** make the seed explicit where draws occur.
  - Before (`system-seed.ts:2-4`): `export function systemSeed(context: { readonly seed?: string }): string { return context.seed ?? 'farmbench'; }`
  - After: `export function systemSeed(context: { readonly seed?: string }): string { if (context.seed === undefined) throw new TypeError('run seed is required for seeded draws'); return context.seed; }`
  - Apply the same fail-closed rule to tool-handler seed resolution (replace `context?.seed ?? 'farmbench'` with a required-seed guard), and update only those tests that intentionally exercise the default seed to pass an explicit value. Add a static gate (extend `scripts/check-security.ts` or a new check) that flags new `?? 'farmbench'` occurrences in seed-bearing paths. This affects test fixtures, not seeded production runs.

## L-4 — Low — `climate` stream registered but not used for climate draws

- **Evidence:** `src/farmbench/core/rng.ts:33` declares `'climate'`; source search finds no `uniform(..., 'climate', ...)` call. Regime selection and severity draw on `weather`: `src/farmbench/engine/weather.ts:724` `uniform(seed, 'weather', yearIndex, 'climate-regime', 0)` and `weather.ts:867` `uniform(seed, 'weather', yearIndex, 'climate-severity', 0)`.
- **Effect:** replays are still exact (the `climate-regime`/`climate-severity` phases cannot collide with day-level weather phases), but the documented "one named stream per stochastic domain" invariant (`lat.md/design-decisions.md#Determinism first`) is not literally true, weakening the meaning of the reserved-stream isolation test (`tests/unit/rng-isolation.test.ts:13-26`).
- **Fix (proposed, text only):** prefer the comparability-neutral option.
  - **Option A (document, no hash change):** add a comment at `weather.ts:716-724` explaining that regimes intentionally share the `weather` stream under reserved phases, linking `[[src/farmbench/core/rng.ts#RNG_STREAMS]]`, and state the same in `lat.md/weather.md#Climate regimes`.
  - **Option B (isolate, hash-changing):** at `weather.ts:724` and `:867`, replace `'weather'` with `'climate'`; this changes every seed's regime draw and therefore requires golden/reference regeneration with `Golden-Update: true` and a `Comparability:` note. Do not do B without explicit approval.

## L-5 — Low — opening stone load uses a hardcoded seed

- **Evidence:** `src/farmbench/engine/scenario.ts:442-445` computes `stoneLoad` via `initialStoneLoadForTexture(soil.texture, uniform('farmbench', 'scenario', 0, 'stone-load:F-001', 0))`.
- **Effect:** this hashed opening attribute is identical for every seed, bypassing the run seed. Same-seed replay is unaffected, but one of the world's initial dated attributes is not seed-varied, and a hidden constant-seed draw exists in the opening path.
- **Fix (proposed, text only):** decide policy explicitly.
  - **Option A (document canonical opening):** record in `lat.md/state-model.md#Opening scenarios` that the canonical opening intentionally uses a fixed seed so all runs share the same stone load, and keep the draw constant (no hash change).
  - **Option B (seed it):** thread the run seed into `buildStartingState`/`buildOpeningState` and replace `'farmbench'` at `scenario.ts:444` with that seed; this changes the opening hash and all goldens/reference artifacts, so it requires golden update trailer + comparability note. Prefer A unless seed-varied openings are required.

## L-6 — Low — no explicit dated-occurrence replay test

- **Evidence:** golden replay pins all 1,460 phase hashes (`tests/golden/noop-run.test.ts:38-71`); RNG isolation tests check coordinate stability only (`tests/unit/rng-isolation.test.ts:12-81`). No test extracts weather/buyer-bid/event occurrence tables per day from two same-seed runs.
- **Effect:** the dated-occurrence table in [step-3](step-3-dated-occurrences.md) is a static proof sketch; a regression that changed day-labelling while preserving the hash (or vice versa) would not be caught by a labelled comparison.
- **Fix (proposed, text only):** add a test file (e.g. `tests/unit/dated-occurrence-replay.test.ts`, with a `tests.md` spec section and `@lat:` backlinks per `lat.md/testing.md#Test specifications`) that, for seed `1`, builds two runs, and for days `1..365` compares: `weatherForRunDay({seed,yearIndex,day}).day` and full record; `rollEvents`/active `EventState` ids per day; market close prices and `reportStepBps` outputs on report days; and auction bid vectors from `auctionBidsFromPrice` for a fixed herd. Assert full equality and assert seed `2` differs on sampled days. This is additive test code only; no source/hash change.

---

## Out-of-scope blockers and verified-good items

- **I-1 (Info, no in-scope fix):** `src/farmbench/engine/agronomy.ts.new` is a ~45 KB stale duplicate containing RNG draws; `scripts/check-architecture.ts:118-124` explicitly allowlists it via `KNOWN_STALE_COPIES`. It is unreferenced by imports (source search) and cannot fail a gate. Recommend deletion in a separate maintenance change; do not touch it in this determinism pass.
- **I-2 (Info, verified):** 79 typed streams with injective framing and bounded output-neutral cache (`rng.ts:7-213`); fixed system set/order (`tick.ts:26-149`, `systems.ts:136-212`); locale-free canonical hashing (`canonical.ts:37-181`); ruleset gating (`run-config.ts:54-58`, `:90-95`, `:136-175`; `systems.ts:69-112`); finance night order frozen (`finance-system.ts:86-146`). No fix.
- **I-3 (Info, verified):** prior High finding fixed — `facade.ts:108` excludes explicit `standard` ruleset from `explicitConfig`, guarded by `tests/unit/p0-canonical-persistence.test.ts:73-81`. No fix.
- **B-1 (blocker, process):** command-based validation was intentionally skipped per operator instruction; no empirical repeated-seed diffs, `bun run reference:check`, golden-test output or `lat check` result is attached. All evidence here is static `file:line` analysis. This is not a repository defect.
- **B-2 (blocker, out of scope):** the earlier audit reported an unrelated aggregate-check failure at `tests/unit/agent-readiness-v2-crossfile.test.ts` (apiary opportunity label). It was not re-verified (no commands) and its subject belongs to another quality focus; no fix is proposed here.

## Recommended fix order

1. **H-1** — pin or fail closed on the default seed for deterministic drivers; this is the largest remaining threat to the reproducibility promise.
2. **M-1** — thread the run seed through `manage_work_windows:enable`; it affects agent-visible day-1 occurrences.
3. **M-2 / L-1** — make Night-close reduction order invariant to field-id layout and assert bit-exact parity; then re-review goldens.
4. **L-2 / L-3 / L-6** — close the remaining canonicality/boundary/test gaps.
5. **L-4 / L-5 / I-1** — documentation or separately authorized changes; no hash change unless explicitly approved.
