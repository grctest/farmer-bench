# Schema-version migration gate farmer — agent-readiness audit

Lens: unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit. Persona: an AI agent committing phases, then probing a legacy store and a future-version store.

**Verdict: READY-WITH-GAPS.** `openRunStore` rejects a newer schema before any write-side pragma, migrates a legacy store forward in per-version transactions before returning a handle, and read-only opens require the exact latest version. State `schemaVersion` is gated by the hub. The remaining gap is encapsulation: the storage functions take a raw `Database` and do not re-assert the schema version, so only callers that go through `openRunStore` are protected.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Store exposes `readSchemaVersion`/`expectedSchemaVersion`. |
| 2 | Version read | [02-version-read.md](02-version-read.md) | `PRAGMA user_version` is the single authority. |
| 3 | Legacy-store probe | [03-legacy-store-probe.md](03-legacy-store-probe.md) | Writable open migrates to the latest version first. |
| 4 | Future-store probe | [04-future-store-probe.md](04-future-store-probe.md) | Rejected with `RangeError` before WAL pragmas. |
| 5 | Watermark gate | [05-watermark-gate.md](05-watermark-gate.md) | `>= 5` gate is reached only through an opened store. |
| 6 | Snapshot read | [06-snapshot-read.md](06-snapshot-read.md) | Read-only handles require the latest schema. |
| 7 | Commit gate | [07-commit-gate.md](07-commit-gate.md) | Commit uses the already-migrated handle. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Unit harness exists; no runtime probe here (Bun absent). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
