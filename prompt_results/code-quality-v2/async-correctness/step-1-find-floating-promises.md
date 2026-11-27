# Step 1 — Find floating promises

Spec §3.1: "run `bun run floating-promises` and list every promise-valued
expression statement." **Command execution was intentionally skipped per
operator instruction**; this step instead reads the authoritative gate and
statically traces every promise-returning call site. See
[step-6-validation.md](step-6-validation.md).

## 1.1 The authoritative rule

`scripts/check-floating-promises.ts` builds the repository's own TypeScript
program (`scripts/check-floating-promises.ts:14-21`) and reports expression
statements whose compiler-resolved type is a promise — `symbol/alias name ===
'Promise'` **or** any type with a `then` property
(`:86-99`). `void <promise>` is the explicitly accepted fire-and-forget form
(`:9`, `:88-90`). `lat.md/scripts-and-tooling.md:17` records why this is used
instead of Biome's nursery rule (the `fc.assert` overload false positive), and
`biome.json:10-29` confirms `noFloatingPromises` is not enabled.

The earlier audit found a blind spot: an `async` callback passed to a
promise-ignoring API is not an expression statement. **That arm has been added**
in current code:

- `PROMISE_IGNORING_METHODS = new Set(['forEach'])`
  (`scripts/check-floating-promises.ts:26`).
- `FOR_EACH_RECEIVERS` = Array/ReadonlyArray/Map/ReadonlyMap/Set/ReadonlySet
  (`:29-36`), resolved via `checker.getTypeAtLocation` on the receiver
  (`:50-55`).
- `isAsyncCallback` checks the `async` modifier (`:38-48`); `Promise` executors
  and explicitly voided calls are excluded (`:57-70`); the second visitor
  reports matching calls (`:102-114`).

## 1.2 Current source survey (read-only)

- `forEach(async …)` / `.map(async …)` / `Promise.allSettled` / `Promise.any` /
  `queueMicrotask` / `setTimeout(async …)`: **no matches** in `src/`.
- `void` expressions in `src/`: only
  `engine/livestock-cohorts.ts:1005-1006` (`void missedMilkingFactor(...)`,
  `void mastitisSccUplift(...)`) and `season/manifests.ts:196`
  (`void _ignoredSeal`). All three are synchronous values (`void`, `string`),
  not promises — no floating promise.
- `.catch(...)`: `validity/production-verifiers.ts:67-69` and
  `validity/evidence.ts:180-182` — both are `await … .catch(() => false)` and
  therefore awaited; the `false` is the intentional "verification failed"
  evidence value.
- All `Promise.all`/async callbacks found are awaited:
  `season/orchestration.ts:395-397` (`await Promise.all(…worker())`),
  `cli/with-single-run.ts:58` (`return await fn(store, runId)`),
  `validity/performance.ts:101-115` (`await fn()` in every sample),
  `season/cli.ts:193,255,257` (`await orchestrateSeason`, `await
  writeSeasonReport`, `await writeLeaderboard`).

**Conclusion:** zero floating promises are visible by static reading of current
source. This agrees with the earlier baseline but is not a runtime gate result.

## 1.3 Residual blind spots in the gate (no current code affected)

1. `PROMISE_IGNORING_METHODS` contains only `forEach`
   (`scripts/check-floating-promises.ts:26`). `map`, `filter`, `reduce`,
   EventEmitter `.on`/`.once`, and custom callback registrars that drop the
   callback result are not covered. `arr.map(async …)` as an expression
   statement yields `Promise<T>[]`, so the expression-statement visitor
   (`scripts/check-floating-promises.ts:87-97`) does not flag it either.
2. `isKnownPromiseIgnoringCall` only recognizes receivers whose type symbol is
   one of six collection names (`:29-36,50-55`). A `forEach`-like method on a
   typed array, custom iterable, or domain object would be missed.
3. `isPromiseExecutor` (`:57-64`) deliberately excludes every call whose parent
   is `new Promise(...)`; an `async` executor that rejects would escape as an
   unhandled rejection. No current source uses one.

Proposed text-only fixes: extend the method/receiver sets and add a fixture test
that feeds a representative snippet through the checker. Details in
[findings-and-fixes.md](findings-and-fixes.md) (A-05). Do **not** enable Biome's
nursery rule — the documented `fc.assert` rationale remains valid
(`lat.md/scripts-and-tooling.md:17`).
