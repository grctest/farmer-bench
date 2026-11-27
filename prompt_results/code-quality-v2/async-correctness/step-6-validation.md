# Step 6 — Validation

Spec §3.6 lists `bun run floating-promises`, `bun run check`, `bun test`,
determinism tests, and `lat check`.

**Command-based validation was intentionally skipped per operator instruction.**
This audit is analysis-only and resource-restricted: no `bun`, test, benchmark,
CLI probe, or `lat check` command was executed. The `lat_check` tool was also
not invoked. No validation output can therefore be attached as evidence; any
PASS/FAIL claim in this folder is explicitly a **static-reading conclusion**,
not a command result.

## 6.1 What was done instead

- Read the design docs named in spec §1 and the source files named in §4:
  `providers/session.ts#runProviderDay`, `providers/types.ts#ProviderError/
  classifyProviderError`, `persistence/run-store.ts#openRunStore`,
  `persistence/archive.ts#writeRunArchiveManifest`,
  `season/orchestration.ts#orchestrateSeason`,
  `scripts/check-floating-promises.ts`, and `biome.json`.
- Traced promise flows with `Read`/`Grep`/`Glob` only: `await`/`return` sites,
  `catch` blocks, provider calls, abort/timeout listeners, fs writes, and
  manifest hashing.
- Used `lat_search` (returned no results — no API key configured) and direct
  `lat.md` reads; the fast `lat_locate`/`lat_refs` tools are available but no
  graph-dependent conclusion relies on them.
- Cross-checked the earlier `code-quality/async-correctness/` report as a light
  reference only; every claim in this folder was re-verified against current
  source.

## 6.2 Static conclusions (not command results)

| Check | Static reading result | Evidence |
|---|---|---|
| Floating promises | None found in current source | step-1; gate at `scripts/check-floating-promises.ts:86-114` |
| Promises awaited/returned | All traced seams awaited or returned | step-2; `session.ts:655-677,844,959,976`; `orchestration.ts:395-397` |
| Typed provider failures | `ProviderError` preserved end to end | `providers/types.ts:137`; `openrouter.ts:164-167`; `session.ts:702,775-789` |
| Harness faults typed at tool boundary | Yes, except `invokeBatch` throw path | `dispatcher.ts:1390-1407`; gap A-03 |
| Commit/archive ordering | Preserved and awaited | `attempt.ts:686-722`; `archive.ts:137-223` |
| Wall clock out of hashes | State hash clean; manifest seal still leaks | `manifests.ts:27-70,98-104`; gap A-01 |
| Gate coverage | `forEach(async …)` covered; other APIs not | `scripts/check-floating-promises.ts:26-36,102-114`; gap A-05 |

## 6.3 Validation required before any future implementation

After a separate operator-authorized implementation of the proposals in
[findings-and-fixes.md](findings-and-fixes.md), run in a healthy environment:
`bun run floating-promises`, `bun run types`, `bun run lint`, `bun run check`,
`bun test` (including the focused provider/season/determinism subsets), a fixed-
seed offline probe, and `lat check`. Treat these as **future obligations**, not
as results of this audit. Because A-01 changes hash inputs, manifest/progress
readers and any committed golden or reference artifacts must be reviewed in the
same change.
