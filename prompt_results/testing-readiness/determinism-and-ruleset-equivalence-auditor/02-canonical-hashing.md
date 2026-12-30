# Invariant 2 — Canonical hashing across processes and locales

**Verdict: PASS** (`source-verified` + `runtime-probed`).

## Intent (docs)

- `lat.md/provenance-integrity.md#Canonical hashing`: canonical JSON plus SHA-256 gives stable identity independent of key order or locale; keys sort by UTF-16 code units through `compareCodeUnits`, never `localeCompare`.
- `lat.md/state-model.md#Canonical envelopes`: object key order is UTF-16 code-unit order; insertion order never changes a digest; `-0` normalizes to `0`.
- `lat.md/provenance-integrity.md#Determinism and canonical shape`: scored canonical hashes exclude wall-clock timing and diagnostics.
- `lat.md/simulation.md#Determinism`: `canonicalHash` prefixes SHA-256 with `farmbench-canonical-json-v1`.

## Source verification

- `src/farmbench/core/canonical.ts#canonicalHash` (line 68) → `hashCanonicalBody` uses `farmbench-canonical-json-v${CANONICAL_VERSION}\0` + `canonicalStringify`.
- `src/farmbench/core/canonical.ts#compareCodeUnits` (line 280) uses `<`/`>` code-unit comparison; the only `localeCompare` hits in `src/farmbench` are diagnostics/ordering sites listed in [findings-and-fixes.md](findings-and-fixes.md) (F5), not in `canonical.ts`.
- `canonicalStringify` rejects non-finite/unsafe numbers, cycles, sparse arrays, accessors, symbol keys, non-plain prototypes and the reserved `$farmbenchType` key; normalizes `-0`; sorts `Map`/`Set` entries by code units.
- `src/farmbench/engine/state/canonical.ts#toCanonical` / `hashCanonical` and `src/farmbench/engine/state/model-canonical.ts#hashModel` are opt-in envelope helpers; per `lat.md/state-model.md`, no production seam calls them (only property tests do).
- `src/farmbench/engine/facade.ts#stateHash` calls the uncached `canonicalHash` (no stale cache identity in the boundary digest); `canonicalHashCached` is test/benchmark-only.
- `src/farmbench/persistence/archive.ts#buildRunArchive` sorts entries by code-unit path and hashes `{runId, entries:[{path,size,hash}]}`.

## Runtime probes

1. **Insertion order and `-0`** (`runtime-probed`): `canonicalHash({z:[1,2],a:{y:1,x:2},m:-0})` equals `canonicalHash({m:0,a:{x:2,y:1},z:[1,2]})` =
   `d740cb0782b8244dcad47cbd282f8fbe10c3b1d8e27e1b55d19d27dc48c53772`.
2. **Non-ASCII keys** (`runtime-probed`): reversing insertion order of `{Ä,Z,a,ä,б,Б}` produced the same digest; canonical string was `{"Z":2,"a":3,"Ä":1,"ä":4,"Б":6,"б":5}` (UTF-16 code-unit order, as documented).
3. **Cross-process + cross-locale replay** (`runtime-probed`): `createRun({seed:'1'})` + 4 `endPhase` ticks produced the same catalog hash, state-hash chain (below) and final snapshot hash under:
   - `LC_ALL=C.UTF-8`, `TZ` unset
   - `LC_ALL=tr_TR.UTF-8`, `TZ=Europe/Istanbul`
   - `LC_ALL=de_DE.UTF-8`, `TZ=Asia/Tokyo`

### Replay hash chain (seed `1`, 4 ticks)

- `catalogHash = 052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`
- initial `stateHash = 779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517`
- tick 1 `= a0803e0b6792b0d29d6d8f1b9e7e6c8cff067b685274f1370a1ba72c56d2cc10`
- tick 2 `= 6435aca6d37331ee087f41d064439cb389d1fe872b8416fcfe2dc81753a92499`
- tick 3 `= feed4cf4fd93958d71dba7adea6b174154d1c86a577f7a80f05f0ae8158f5537`
- tick 4 `= f18a34a818f8f868079204c8b19207f3327b9f78609896cfe52be090a8a04291`
- `snapshot(run).stateHash` after tick 4 equals the same `f18a34a8…` (facade/snapshot agreement).
- `finalClock = {yearIndex:0, day:2, phase:'morning', ticks:4}`.

4. **Archive root determinism** (`runtime-probed`): two consecutive `buildRunArchive` calls on the same run directory returned the same root
   `c9658c9c28b840d7d4007ea510b05ab3e7cc9eca40bccadd270b8bfcbe45ddb0`, and `verifyRunArchiveManifest` returned `true`.

## Divergence noted

The committed golden no-op canary is stale (separate evidence finding, not a canonical-hashing defect): see [07-evidence-and-gates.md](07-evidence-and-gates.md) and F1.

## Conclusion

Canonical hashing is deterministic across insertion order, non-ASCII keys, processes, timezones and locales.
