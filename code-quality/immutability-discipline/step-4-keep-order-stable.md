# Step 4 — Keep order stable

Confirm that rewrites do not reorder object keys or array elements in a way that
changes hashed bytes. This document records the order contracts found in source;
it proposes no edits.

## 4.1 Object keys are normalized by the encoder

`core/canonical.ts#encode` sorts every plain object's own keys before emitting
JSON:

```ts
const keys = Object.keys(record).sort(compareStrings);   // canonical.ts:147
```

`compareStrings` delegates to `compareCodeUnits` (`:166-169`, `:180-182`), which
compares UTF-16 code units and never uses locale-sensitive `localeCompare`.
`lat.md/design-decisions.md#Hash order` states that canonical serialization
"excludes object-key order", and `lat.md/provenance-integrity.md#Canonical hashing`
confirms stable identity independent of key order or locale.

**Implication for proposed fixes:** an immutable rewrite that spreads fields in a
different insertion order does **not** change the state hash. This is why the
F-01 proposals (delete-on-copy instead of `undefined` keys) are hash-neutral for
object keys. Insertion order still matters for *observation* readability and for
any code that uses `Object.keys` outside the canonical path, so the proposals keep
the original key position.

`Map` entries (`:114-121`) and `Set` values (`:123-128`) are likewise sorted before
serialization, so those collections cannot perturb a hash either.

## 4.2 Array order is observable and pinned

Arrays *are* serialized in element order (`canonical.ts`: `value.map(...).join(',')`
inside the array branch, `:105-…`). The order contracts are:

| Contract | Source | Role |
|---|---|---|
| `CANONICAL_SYSTEM_ORDER` | `engine/tick.ts:18-35` | Fixed phase order clock → climate → … → finance → scoring → observation. |
| `validateSystemOrder` | `engine/tick.ts:122-141` | Throws on unknown / duplicate / out-of-order systems. |
| `assertSameSystemSet` | `engine/tick.ts:105-119` | Uses `filter` (order-preserving) for missing/extra diagnostics. |
| Finance subsystem order | `engine/finance-system.ts:6-7,75` | Documented as "ledger-posting order and therefore hash order; do not reorder". |
| Night finance order | `lat.md/design-decisions.md#Hash order` | Frozen by design. |
| `profileIds` merge | `engine/facade.ts:180-182` | `[...new Set([...base, ...override])]` — `Set` preserves insertion order. |
| `restoreRun` field sweep | `engine/facade.ts:203-209` | `cloned.fields.map(...)` keeps field order. |
| Event/notice/appointment appends | `engine/effects.ts:152,168,191` | `[...state.<array>, item]` appends at the end. |

All immutable rewrites sampled in [step-2](step-2-return-new-state.md) use `map`,
`filter`, `[...array, item]`, or `const arr = [...state.arr]` followed by indexed
replacement (`zone-commit.ts:105,115`). None uses `sort` or `reverse` on a state
array. The few `sort` calls found (`observe-views.ts:248-250`,
`canonical.ts:114,127`) operate on fresh observation views or canonical encoding
locals, never on `FarmState`.

## 4.3 Ordering of the defect-class fixes

- `engine/livestock-tick.ts:1170-1176`: the proposed delete-on-copy keeps the
  `newbornHead` key's original position and leaves `state.livestock` element order
  unchanged.
- `engine/poultry.ts:429-434`: the proposed delete-on-copy keeps `cycle.batches`
  order and the relative position of `shellQualityPct`.
- `engine/scheduler/zone-commit.ts:106-110`: removal of a dead local cannot affect
  order.

Because object keys are sorted at hash time and array order is untouched, the
proposals cannot change any golden or reference hash. The gating validation is
`bun run golden` (1,460 phase hashes) and `bun run reference:check` (3 seeds), both
PASS today ([step-6](step-6-validation.md)).

## 4.4 Conclusion

No order-destabilizing rewrite was found, and no reordering is proposed. The
project's encoder makes object-key order a non-issue for hashing while the code's
append-only / map-in-place patterns preserve array order. Recorded as a positive
control (finding **F-06**).
