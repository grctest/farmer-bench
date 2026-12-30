# 06 — Serialization

**Question:** confirm a serialized/reloaded snapshot contains ids, not embedded catalog objects.

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## Persistence path

- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`
  (`snapshot-storage.ts:62`) serializes with `canonicalStringify(state)` and
  stores the raw `sha256HexUtf8` digest over the same string.
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`
  (`snapshot-storage.ts:356`) decodes the JSON with `parsePersistedState`, then
  recomputes the canonical hash and throws `PersistedDataError` /
  `STATE_HASH_MISMATCH` on a mismatch.
- `src/farmbench/core/canonical.ts#canonicalStringify` sorts keys by code unit
  (`compareCodeUnits`), so insertion order cannot change the digest
  (`lat.md/state-model.md#Canonical envelopes`).

## Seed-1 probe

```
bun /tmp/catprobe/probe1.ts   # 2 days, then JSON round-trip of session.run.state
```

| Check | Observed |
|---|---|
| serialized state bytes | 54,577 |
| `stateHash(JSON.parse(json)) === stateHash(state)` | true |
| `assertNoCatalogReferences(parsed, catalog)` after parse | pass |
| serialized state contains catalog definition keys (`base_price_cents`, `days_to_maturity`, `gdd_base_c`) | false |
| `sharedCatalogReferences(state, catalog)` | 0 |

A second probe confirmed the same after `buy_livestock` and 11 phases; the
reloaded run restores `sameStateHash: true` (probe 6) and still rejects a
re-attached live catalog object (`TypeError: farm state embeds 22 catalog object
reference(s)`, probe 6 → `guardAfterReload`).

## What state holds instead of objects

- Ids: `fields[].id` (`F-001`), inventory lot `cropId` (`"diesel"`), `parcelId`,
  `machineId`, etc. — all strings, as shown in the `get_observation` payload
  (`01-orientation.md`).
- Scalars copied out of the catalog at write time (prices, EPD values, GDD
  budgets) rather than catalog rows.

## What works

- Serialization is id-only and hash-stable; a JSON round-trip reproduces the
  exact `stateHash` and passes the guard; the snapshot reader recomputes the
  digest and fails closed.

## What is missing / notes

- `writeSnapshotImpl` does not call `assertNoCatalogReferences` itself. It is
  safe today because every state it receives came through the dispatcher
  boundary, but a direct store call (e.g. a future CLI/archive writer) would not
  be guarded. Recorded LOW in `findings-and-fixes.md`.
- A canonical-stringify of a state holding a catalog object would still produce
  a valid digest (catalog rows are plain JSON) — the guard is the only thing that
  catches the alias, so its placement matters.

## Status

- Runtime probe: performed (seed 1)
- Outcome: **works** — snapshots carry ids, not catalog objects
