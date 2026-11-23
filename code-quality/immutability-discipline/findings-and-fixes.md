# Findings and fixes — immutability discipline

Severity-ranked, source-verified findings from a read-only audit of FarmBench's
`FarmState` mutation discipline against
`code-quality-prompts/13-immutability-discipline.md` and the immutable-state model
in `lat.md/design-decisions.md#Immutable state`, `lat.md/state-model.md`,
`lat.md/state-seams.md`, `lat.md/invariants.md`, and
`lat.md/simulation.md#Farm state and invariants`.

"Source-verified" means each symbol, its current construct, its cache/invariant
contract, and its call sites were read in `src/`, `tests/`, and `lat.md/`.
**No repository file was changed.** Every **Fix** below is a PROPOSED change
(text only) for a later, separate implementation request. No live model provider
was invoked; all validation was read-only (see [step-6](step-6-validation.md)).

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | Two live code paths write `undefined`-valued own keys into state objects (`newbornHead`, `moltDay`/`moltYearIndex`). The canonical encoder rejects `undefined`, so reaching either branch makes `snapshot()`/`stateHash()` throw rather than merely change a hash. | `engine/livestock-tick.ts:1170-1176`, `engine/poultry.ts:429-434` · 1, 3 |
| F-02 | **Medium-High** | State immutability is convention-only: no runtime `Object.freeze` on `FarmState`, yet seven identity-keyed caches would silently return stale values after any future in-place write. | `engine/facade.ts:34,36,299-324`, `core/canonical.ts:16`, `engine/observe.ts:56`, `providers/prompt.ts:180`, `runner/dispatcher.ts:280-288,561-580` · 5 |
| F-03 | **Medium** | No regression test drives the two F-01 branches through `snapshot()`; the existing immutability/golden tests cannot detect a reintroduced `undefined` key. | `tests/unit/engine/state-immutability.test.ts`, `tests/golden/noop-run.test.ts` · 3, 5 |
| F-04 | **Low** | Dead `stamp` local with two `undefined` fields, neutralized by `void stamp`; harmless today but a template for the F-01 defect class. | `engine/scheduler/zone-commit.ts:106-110` · 3 |
| F-05 | **Info (works)** | Zero in-place `FarmState` writes, zero aliased-then-mutated state refs, 1,404 state spreads, correct delete-on-copy, and a passing deep-freeze tick test — the immutability goal is already met. | `src/farmbench/**`, `tests/unit/engine/state-immutability.test.ts` · 1, 2, 4 |
| F-06 | **Info (env)** | Validation baseline: types/golden/reference/cycles/arch/catalog/immutability PASS; full `bun run check` blocked by git `dubious ownership`, bun 1.4.4 crashed one suite, `lat check` unavailable. | `step-6-validation.md` · 6 |

---

## F-01 — High — `undefined`-valued own keys in state break canonical hashing

### Site A — `engine/livestock-tick.ts:1170-1176`

- **Evidence:**

  ```ts
  ...(calved && dystocia?.calfLost !== true
    ? { newbornHead: Math.max(1, birthGain) }
    : nextDaysSinceBirth !== undefined &&
        nextDaysSinceBirth > 3 &&
        herd.newbornHead !== undefined
      ? { newbornHead: undefined }
      : {}),
  ```

  `finalHerd` at `:1177` is built from this spread; `withDeaths` (`:1181-1191`),
  `withBirth` (`:1193-1199`), `calvedBase` (`:1200-1217`) and `applyDetail`
  (`:1218-1262`) all propagate it into the herd returned by `updateLivestock`,
  which `engine/livestock.ts:488` writes into the tick's new state. The field is
  declared `newbornHead?: number | undefined` at
  `engine/state/herd-state.ts:149` and read at
  `engine/livestock-husbandry.ts:125-126,299,377`.

- **Effect:** `core/canonical.ts#encode` enumerates `Object.keys(record)` (`:147`)
  and rejects `undefined` at `:87-89` (`Canonical JSON does not allow values of
  type undefined` — confirmed by a direct probe in
  [step-6](step-6-validation.md)). Any `snapshot(run)` or
  `stateHash(state)` after this branch throws, so `SNAPSHOT_CACHE` /
  `NAV_CACHE` can never be populated and replay, observation, and scoring are
  corrupted. The condition (tracked newborn older than 3 days with no calving
  this tick) is not exercised by golden or reference runs, so current standard
  hashes are unchanged.
- **Fix — PROPOSED:** keep the positive spread, replace the `newbornHead:
  undefined` branch with `{}`, and delete the key from a fresh copy when the
  expire condition holds. Concretely, at `livestock-tick.ts:1170-1176` make the
  third branch `: {}`; after `finalHerd` is materialized (`:1177`), compute
  `const base = { ...finalHerd } as typeof finalHerd & { newbornHead?: number }; if (expireCondition) delete base.newbornHead;` and use `base` in place of
  `finalHerd` from `:1181` onward. Do **not** change `head` math, birth/death
  ordering, or `state.livestock` element order. Canonical object keys are sorted
  at `canonical.ts:147`, so key position is hash-neutral, but keep the original
  position for readability. No `Golden-Update` trailer needed.

### Site B — `engine/poultry.ts:429-434`

- **Evidence:**

  ```ts
  return {
    ...batch,
    moltDay: undefined,
    moltYearIndex: undefined,
    shellQualityPct: Math.min(100, (batch.shellQualityPct ?? 96) + 4),
  };
  ```

  This is the molt-recovery branch of `advanceLayerProgramNight` (`poultry.ts:389-441`);
  `withCycle` (`:87-94`) stores the batches in
  `state.livestock[].poultryCycle.batches`. The fields are declared optional at
  `engine/state/herd-state.ts:296-297`.

- **Effect:** identical to Site A — the next whole-state canonical hash throws.
  The recovery branch is not covered by the passing golden/reference baselines,
  so hashes are unchanged today.
- **Fix — PROPOSED:** materialize a fresh batch and delete the two keys from that
  copy:
  `const nextBatch = { ...batch, shellQualityPct: ... } as PoultryBatchState & { moltDay?: number; moltYearIndex?: number }; delete nextBatch.moltDay; delete nextBatch.moltYearIndex; return nextBatch;`.
  Preserve `batches` array order and the `shellQualityPct` value. Alternatively
  introduce one small local helper used by both sites that omits keys from a
  spread result (no such helper exists today; `lat.md/design-decisions.md#Cycle-free module graph`
  would place it in a leaf module). Do not alter molt timing or quality math.

## F-02 — Medium-High — immutability is convention-only across seven identity caches

- **Evidence:** `engine/facade.ts#snapshot` / `#navSnapshot` (`:299-324`) cache in
  `WeakMap`s declared at `:34,36`; `core/canonical.ts:16` caches subtree strings in
  `CANONICAL_STRING_CACHE` and its doc at `:20-29` says "Callers must treat cached
  objects as immutable, as the engine does"; `engine/observe.ts:56` caches
  observations by `FarmState`; `providers/prompt.ts:180` caches prompt bodies by
  `session.run.state`; `runner/dispatcher.ts:280-288,561-580,1458-1467` caches
  snapshot and tool names through explicit state-identity comparisons;
  `runner/reflection.ts:40-43` states "Engine state is immutable, so identity
  alone would be safe". Source scan found **zero** `Object.freeze` calls on
  `FarmState` (the three freezes at `application-constraints.ts:592`,
  `market-sale-paths.ts:210`, `tools/registry.ts:441` are static config).
- **Effect:** no current defect, but a single future in-place write to a cached
  object would make every one of these caches return a stale hash, NAV,
  observation, or tool list with no error — the exact corruption the spec guards
  against. The existing `tests/unit/engine/state-immutability.test.ts:12-56`
  deep-freezes only the `endPhase` path, not tool handlers or domain helpers.
- **Fix — PROPOSED (process + code, not applied):**
  1. Add a gated structural freeze helper (e.g. `deepFreezeState(state)` in a leaf
     module) invoked on state returned by `facade.ts#createRun` (`:156-162`),
     `#restoreRun` (`:212-218`), `#endPhase` (`:279-289`), and `tick.ts#runTick`
     (`:97`), active under `FARMBENCH_VALIDATE=always` or test mode. Mirror the
     test helper at `tests/unit/engine/state-immutability.test.ts:13-18`.
  2. Extend the deep-freeze test to tool-handler paths
     (`runner/dispatcher.ts#invokeToolCore`) so a future write anywhere throws
     during CI.
  3. Gate rollout on `bun run golden` + `bun run reference:check` staying
     byte-identical; freezing must not change `structuredClone` or canonical
     serialization behavior. If performance under O(state) freeze is unacceptable,
     keep the freeze test-only and document that identity caching relies on
     convention.

## F-03 — Medium — no regression test for canonical omission on the F-01 branches

- **Evidence:** `tests/unit/engine/state-immutability.test.ts:22-55` covers ticks,
  restore isolation, and structural sharing; `tests/unit/engine/facade.test.ts:125-132`
  covers NAV/snapshot parity; `tests/unit/zz-todo-v3-contracts.test.ts:1052-1065`
  covers cached-vs-plain canonical equality; `tests/golden/noop-run.test.ts:39-65`
  pins 1,460 hashes. None constructs a herd with `newbornHead` past day 3 or a
  poultry batch in molt recovery, then calls `snapshot()`.
- **Effect:** a reintroduced `undefined` key would pass all current suites until a
  realism/poultry run hit the branch in production, at which point hashing throws
  rather than degrading gracefully.
- **Fix — PROPOSED:** add a test (natural home `tests/unit/engine/state-immutability.test.ts`
  or a new `tests/unit/engine/canonical-omission.test.ts`) that (a) builds a state
  with a herd carrying `newbornHead` and advances past the 3-day window, and
  (b) builds a laying batch with `moltYearIndex`/`moltDay` and advances past
  `MOLT_RECOVERY_DAYS`; after each, assert `snapshot(run).stateHash` equals
  `canonicalHash(state)` via `stateHash`, and that neither herd nor batch has an
  own `undefined`-valued key (`Object.values(obj).every(v => v !== undefined)`
  plus `!Object.hasOwn(obj, 'newbornHead')` / `'moltDay'`). Reference the spec with
  one `# @lat:` comment next to each test, per `AGENTS.md`. This test should land
  together with F-01.

## F-04 — Low — dead `undefined`-valued `stamp` local in zone-commit

- **Evidence:** `engine/scheduler/zone-commit.ts:106-110`:

  ```ts
  const stamp = {
    lastTillageYearIndex: undefined as number | undefined,
    lastTillageDay: undefined as number | undefined,
  };
  void stamp;
  ```

  `stamp` has no consumers; `void stamp` exists solely to satisfy
  `noUnusedLocals`. The live `fields[fieldIndex]` update at `:115-…` uses
  `{ ...field, … }` with real values.

- **Effect:** none at runtime, but the shape is a ready-made template for the
  F-01 defect if a future patch spreads `stamp` into a field.
- **Fix — PROPOSED:** delete the four lines (`:106-110`); proven no functionality
  depends on them (`void stamp` is the only reference). If the fields are needed
  later, add them with the project's conditional-spread convention
  (`...(cond ? { lastTillageDay: value } : {})`), never as `undefined`.

## F-05 — Info (works) — immutability controls already in place (do not regress)

- **Evidence:** zero direct `state.<path> = …` assignments in `src/farmbench/`
  (the only two grep matches are `typeof state.notices = []` type annotations at
  `engine/bees.ts:805,1209`); zero `state.<path>.push/splice/sort/…`; zero
  aliased-then-mutated state references under a strict scripted scan; 1,404 state
  spreads; 124 conditional-spread sites; correct delete-on-copy at
  `engine/land-enterprises.ts:250-252,301-305`, `engine/owner-exposure.ts:79-84`,
  and `engine/memory.ts:541-551,582-619`; `engine/effects.ts#applyEffect`
  (`:118-201`) and `engine/ledger.ts#postLedgerEntry` (`:127-…`) rebuild state;
  `engine/tick.ts#runTick` (`:87-97`) rebinds through `system.run`;
  `runner/dispatcher.ts:1388` spreads `session.run` into `nextRun`;
  `tests/unit/engine/state-immutability.test.ts:22-55` deep-freezes and passes;
  object keys sorted at `core/canonical.ts:147` and arrays appended only via
  `[...arr, item]` / `map` / `filter`.
- **Effect:** these are the controls the proposed fixes must preserve. `snapshot`
  and `navSnapshot` cache by identity and return identical objects for the same
  state (`tests/unit/engine/facade.test.ts:125-132`), and `cachedObservation`
  behaves likewise (`tests/unit/engine/observe-cache.test.ts:10-29`).
- **Fix — none.** Recorded so implementation of F-01…F-04 does not weaken existing
  guarantees.

## F-06 — Info (environment) — validation baseline and blockers

- **Evidence:** captured in [step-6](step-6-validation.md).
  `bun run types` → exit 0; `bun run golden` → 5 pass / 0 fail / 9 assertions;
  `bun run reference:check` → "Reference year verified (3 seeds, 1 fields, 12
  scenarios)"; `bun run cycles` → "No runtime import cycles found"; `bun run arch`
  → "Architecture boundaries passed (281 engine file(s))"; `bun run catalog` →
  hash `55ee8970…a894290bc1b0a11394955faaceca`; invariant suite under bun 1.3.14 →
  7 pass; immutability + facade + observe-cache suites → 10 pass / 27 assertions.
  Full `bun run check` failed at `file-size` with
  `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`
  (sandbox git condition); bun 1.4.4 crashed the invariant suite with
  `panic(main thread): abort() called` while 1.3.14 passed; `lat check` returned
  `Check failed` with no detail and no `lat` CLI is installed — the tool was run
  before any deliverable file was created.
- **Effect:** no validation failure is attributable to this read-only audit. The
  golden and reference passes confirm current hashes and behavior are unchanged.
- **Fix — PROPOSED (process, not code):** after F-01/F-04 are implemented, rerun
  `bun run types`, `bun run golden`, `bun run reference:check`, and the
  immutability suite under bun 1.3.14 with a healthy git `safe.directory`, then
  run the full `bun run check` and `lat check`. Expect no golden update and no
  comparability impact.
