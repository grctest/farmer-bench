# Step 3 — Preserve canonical shape

Confirm that absent extended keys stay absent and that no rewrite introduces an
`undefined` key into a state object. Here "canonical shape" means the exact set of
own keys that `core/canonical.ts` will serialize.

## 3.1 Why omission matters

`FarmState = FarmCore & Partial<ExtendedFarmSystems>` (`engine/state/types.ts:494`).
The `ExtendedFarmSystems` interface (`:386-482`) marks every seam optional, and its
doc states that "Absent keys are omitted from canonical JSON, which is what keeps
`standard` runs bit-identical with or without the extension code present" (`:379-385`).
`lat.md/design-decisions.md#Realism behind data presence` repeats the contract.

Two independent mechanisms enforce this:

1. **Type level** — `exactOptionalPropertyTypes` is on (`tsconfig.json`); an
   optional field cannot be assigned `undefined` through a typed property write.
2. **Canonical level** — `core/canonical.ts#encode` enumerates `Object.keys(record)`
   (`:147`) and serializes every own key, including ones whose value is
   `undefined`. `undefined` is not a supported value: `:87-89` throws
   `Canonical JSON does not allow values of type undefined`.

Consequently "do not add `undefined` keys" is not a hash-stability preference —
it is a hard runtime requirement for `snapshot()` and `stateHash()`. A direct
read-only probe confirmed the behavior:

```
bun -e "import {canonicalStringify} from './src/farmbench/core/canonical.ts';
        canonicalStringify({a:1,b:undefined})"
=> THROWS: Canonical JSON does not allow values of type undefined
```

## 3.2 The discipline in normal code

124 conditional-spread sites are the established way to add a key only when it
exists. Representative sites:

- `engine/facade.ts:108-129` — run-config selection keys are spread only when the
  caller supplied them; `:183-185` conditionally adds `shockFrequencyMultiplier`.
- `engine/facade.ts:217` — `...(options.validateAlways === true ? { validateAlways: true } : {})`.
- `engine/agronomy.ts:1129-1131`, `engine/crop-completion.ts:1138-1150`,
  `engine/crop-operations.ts:1168`, `engine/ecosystem-markets.ts:421` — optional
  numeric/boolean fields are added only when non-default.
- `engine/livestock-tick.ts:1162-1176` and `engine/observe-views.ts:1288` mix
  positive conditional spreads with negative ones; the negative ones are §3.3.

The `delete`-on-a-copy pattern also preserves omission:
`engine/land-enterprises.ts:250-252,301-305` and `engine/owner-exposure.ts:79-84`
remove keys from a fresh object rather than writing `undefined`.

## 3.3 Defect class: explicit `undefined` own keys

### 3.3.1 `engine/livestock-tick.ts:1170-1176`

```ts
...(calved && dystocia?.calfLost !== true
  ? { newbornHead: Math.max(1, birthGain) }
  : nextDaysSinceBirth !== undefined &&
      nextDaysSinceBirth > 3 &&
      herd.newbornHead !== undefined
    ? { newbornHead: undefined }
    : {}),
```

The `newbornHead?: number | undefined` field (`engine/state/herd-state.ts:149`) is
intended to disappear once the newborn age window closes, but the code creates an
own property whose value is `undefined`. `finalHerd` (`:1177`) flows through
`appendHerdMovement` / `recordHerdBirth` / `applyDetail` and is written into the
herd returned by `updateLivestock`, so it is part of hashed state.

- Effect: after this branch runs, any `snapshot(run)` / `stateHash(state)` throws
  at `core/canonical.ts:87-89`; identity caches cannot be populated and replay /
  scoring are corrupted. The condition requires a tracked `newbornHead` older than
  three days with no calving this tick, which the golden/reference baselines do
  not exercise — hence current hashes are unchanged.
- **Proposed fix (not applied):** replace the negative branch with a
  `delete` on a fresh copy after the spread object is materialized, e.g. compute
  `const base = { …spread result }` as today but use `{}` for the third branch,
  then, when the expire condition holds, `const next = { ...base } as HerdState & { newbornHead?: number }; delete next.newbornHead; return next;`.
  Preserve the order of `livestock` array elements and the order of all other
  herd keys; canonical encoder sorts object keys at `:147`, but array order must
  stay byte-identical.

### 3.3.2 `engine/poultry.ts:429-434`

```ts
return {
  ...batch,
  moltDay: undefined,
  moltYearIndex: undefined,
  shellQualityPct: Math.min(100, (batch.shellQualityPct ?? 96) + 4),
};
```

`moltDay?: number | undefined` and `moltYearIndex?: number | undefined`
(`engine/state/herd-state.ts:296-297`) live on `PoultryBatchState`, which is stored
in `state.livestock[].poultryCycle.batches` via `withCycle` (`poultry.ts:87-94,
418-441`). The molt-recovery branch writes both keys as `undefined`.

- Effect: identical to §3.3.1 — the next canonical hash of the state throws.
  Not exercised by the passing golden/reference baselines, so standard hashes are
  unchanged today.
- **Proposed fix (not applied):** materialize the batch as a fresh object and
  delete the two keys from that copy, e.g.
  `const nextBatch = { ...batch, shellQualityPct: ... } as PoultryBatchState & { moltDay?: number; moltYearIndex?: number }; delete nextBatch.moltDay; delete nextBatch.moltYearIndex; return nextBatch;`
  Alternatively, use a small local helper that omits keys from a spread result.
  Keep batch order inside `cycle.batches` and the `shellQualityPct` value/insertion
  position unchanged.

### 3.3.3 `engine/scheduler/zone-commit.ts:106-110`

```ts
const stamp = {
  lastTillageYearIndex: undefined as number | undefined,
  lastTillageDay: undefined as number | undefined,
};
void stamp;
```

Dead local, neutralized by `void stamp`; it never reaches state. It is recorded
because reusing it as a state patch would introduce the same defect class.

- **Proposed fix (not applied):** remove the dead declaration (no functionality
  depends on it; `void stamp` is its only consumer) or replace it with a typed
  conditional-spread helper if a future patch needs those fields. Do not wire it
  into `fields[fieldIndex]` with `undefined` values.

## 3.4 Standard-run hash neutrality

Every proposed fix preserves the byte-level canonical form for existing baselines:

- Golden (`tests/golden/noop-run.test.ts:39-65`) pins 1,460 phase hashes and the
  initial hash; the affected branches are not in that no-op path, so the pinned
  bytes are unchanged.
- `bun run reference:check` verifies 3 seeds / 12 scenarios and passes.
- After implementation, re-run both plus `bun run types`; no `Golden-Update: true`
  trailer should be needed because comparability is unchanged (README:50).

## 3.5 Conclusion

The normal omission discipline is strong (124 conditional spreads, copy-deletes,
`exactOptionalPropertyTypes`). The one real defect class is three sites that
create `undefined`-valued own keys (two live, one dead). Proposed rewrites are in
finding **F-01**; a regression-coverage proposal is in **F-03**.
