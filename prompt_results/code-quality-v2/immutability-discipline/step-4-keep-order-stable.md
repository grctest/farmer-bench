# Step 4 — Keep order stable

Object-key and array order must not change during a rewrite, because hash and
prompt bytes are observable. Analysis-only: no code changed.

## Canonical hashing

- `src/farmbench/core/canonical.ts:146` sorts object keys with `compareStrings`
  → `compareCodeUnits` (`:165-179`), so canonical object-key insertion order is
  hash-neutral. Keeping insertion order stable is still required for
  non-canonical serializers (see below).
- `src/farmbench/core/canonical.ts:106-127` sorts `Map` entries by key and
  `Set` values before encoding — insertion order there is also hash-neutral.
- Array order is **not** neutral: `canonical.ts:104-105` encodes elements in
  iteration order. All copy-rewrites found preserve order:
  `[...arr, item]` (`src/farmbench/engine/waste-system.ts:298-311`),
  `.map` (`src/farmbench/engine/crop-operations.ts:530`),
  `.filter` (`src/farmbench/tools/registry/insurance.ts:650`),
  and `.splice`/index assignment on copied arrays
  (`src/farmbench/tools/registry/operations.ts:305-311`,
  `src/farmbench/tools/registry/markets.ts:1127-1132`).

## System / night order

- `src/farmbench/engine/tick.ts:26-43` freezes `CANONICAL_SYSTEM_ORDER`;
  `:130-148` `validateSystemOrder` rejects out-of-order, duplicate, and
  unknown systems; `:113-127` `assertSameSystemSet` rejects subsets/extras.
- `lat.md/design-decisions.md#Hash order` records night finance order and
  evidence sorting as frozen; `src/farmbench/engine/observe.ts#buildObservation`
  sorts with `compareCodeUnits` rather than locale (per that doc).

## Non-canonical order that reaches prompts

`src/farmbench/providers/prompt.ts:454` uses plain `JSON.stringify` on
`session.run.state.memory.sections` (and `:306,428,455` on other projections),
so **object key insertion order is observable in prompt bodies** even though
canonical hashing sorts keys. Rewrites that rebuild memory sections must keep
the original key order. `src/farmbench/engine/memory.ts:541-562,582-619`
currently does so by spreading the existing object before adding/replacing
keys, and `:612-617` restores entry ids with `Object.defineProperty`.

## Findings

No key-order or element-order change was found in any rewrite in scope. No
production change is proposed for step 4; the only related hardening is the
general state-scan test in `findings-and-fixes.md` L-03.
