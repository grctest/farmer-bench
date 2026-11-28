# Stage 6 — Tamper evidence

An altered row must fail integrity verification, not be silently accepted.

**What works (`source-verified`).** `parseHashedRow` (`snapshot-storage.ts:233-248`) recomputes `sha256HexUtf8(canonicalStringify(decoded))` and throws typed `PersistedDataError('ROW_HASH_MISMATCH', …)`; `parseSnapshotRow` (`:328-350`) throws `STATE_HASH_MISMATCH` then `INVALID_PERSISTED_DATA` on invariant failure. `src/farmbench/persistence/persisted-json.ts#PersistedDataError` codes are documented in `lat.md/persistence-formats.md#Persisted JSON`. `tests/unit/persistence/integrity.test.ts` source-specifies these failures (`committed-artifact`).

**What is broken/missing (`source-verified`).** NULL hashes are treated as "legacy OK" at both layers (`:238-239`, `:336-337`), so an in-range value substitution on a NULL-hash row is undetectable. See F1 and F4.

**Fix.** Enforce non-null digests at v10+ while preserving an explicit legacy exemption only for genuinely old stores. See F1 and F4 in `findings-and-fixes.md`.
