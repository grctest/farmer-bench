# Stage 2 — Canonical hash

Question: trace `canonicalHash` to confirm a single deterministic serialization feeds the state hash.

## What works

- `src/farmbench/core/canonical.ts#canonicalHash` prefixes the digest domain and hashes `canonicalStringify` output with SHA-256; `canonicalStringify` sorts object keys, Map keys and Set values by UTF-16 code units (`compareCodeUnits`), and rejects non-finite/unsafe numbers, `-0`, cycles, symbol keys, accessors, non-plain prototypes and the reserved `$farmbenchType` tag (source-verified; `lat.md/provenance-integrity.md#Canonical hashing`).
- `CANONICAL_VERSION` (`farmbench-canonical-json-v1`) plus a NUL separator bind digests to the format.
- `sha256HexUtf8` is the raw byte digest used for persisted snapshots, so both families share one serializer.

## What is broken or missing

- Nothing; the serializer is deterministic and locale-independent.

## Evidence

- Source-verified: `core/canonical.ts`.
