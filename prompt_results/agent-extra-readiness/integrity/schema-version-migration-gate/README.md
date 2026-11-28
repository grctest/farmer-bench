# Schema-version migration gate — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit.

**Verdict:** future stores are rejected and writable legacy stores are migrated forward in per-step transactions at `openRunStore`. Gaps: two distinct version spaces conflated by the prompt, no row-hash backfill at v10, low-level parsers that skip the open-time gate, and no agent-observable store version.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed/test-harness probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Two version spaces: `PRAGMA user_version` vs `FarmState.schemaVersion` |
| 2 Version read | [02-version-read.md](02-version-read.md) | `readSchemaVersion` authoritative, 4 callers |
| 3 Legacy-store probe | [03-legacy-store-probe.md](03-legacy-store-probe.md) | Forward migrations in per-step transactions |
| 4 Future-store probe | [04-future-store-probe.md](04-future-store-probe.md) | Rejected by both gate functions |
| 5 Watermark gate | [05-watermark-gate.md](05-watermark-gate.md) | v5 gate crossed correctly; v10 rows unhashed |
| 6 Snapshot read | [06-snapshot-read.md](06-snapshot-read.md) | Low-level parsers bypass open-time gate |
| 7 Commit gate | [07-commit-gate.md](07-commit-gate.md) | No upper-bound re-assert at commit |
| 8 Evidence & settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Gate holds on normal path; invisible to agent |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 findings, severity-ranked |

Key docs: `lat.md/persistence-formats.md#Snapshot storage module` and `#Migrations module`, `lat.md/invariants.md#Invariant hub`, plus root `README.md`.
