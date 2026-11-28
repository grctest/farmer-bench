# Stage 2 — Canonical hash

Is `canonicalHash` the single deterministic serialization source?

**What works (`source-verified`).** `src/farmbench/core/canonical.ts#canonicalHash` (`:37-45`) prepends `farmbench-canonical-json-v${CANONICAL_VERSION}\0` to `canonicalStringify(value)` before SHA-256. `canonicalStringify` (`:11-13`, `:64-165`) rejects non-finite/unsafe numbers, `-0`, cycles, symbol keys, accessors, non-plain prototypes and the reserved `$farmbenchType` tag; object keys are sorted by UTF-16 code units via `compareCodeUnits` (`:167-183`, never `localeCompare`). `lat.md/provenance-integrity.md#Canonical hashing` and `lat.md/design-decisions.md#Determinism` match.

**What is broken/missing (`source-verified`).** Persisted snapshots hash bare `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`, `run-store.ts:863-864`) — a second hash family. `lat.md/provenance-integrity.md:7` documents the split as intentional, but no helper normalizes the two for comparison. See F3.

**Fix.** Add `canonicalStateDigest(state)` used by both families and store a `hashDomain` tag per digest. See F3 in `findings-and-fixes.md`.
