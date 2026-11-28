# 07 — Persistence, archives and comparability

**Docs:** `lat.md/persistence.md#Snapshots and archives`, `lat.md/provenance-integrity.md`. **Source:** `persistence/run-store.ts#openRunStore` (`:264-284`), `persistence/archive.ts`, `engine/scoring.ts#scoreFarmRun`, `validity/retention.ts`. Evidence `S`,`A`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Snapshot hash chain across years | `openRunStore` commits per phase; archive seals rows | guarded |
| Results stay comparable | `scoreFarmRun` single NAV authority; retention gates archived runs | guarded |
| Multi-year deadlines reach agent | `observe.ts#buildObservation` publishes deadlines/overdue items | guarded |

## Verdict

**HELD.** Committed artifacts (`lat.md/persistence.md`, `lat.md/provenance-integrity.md`, `A`) agree with source. A multi-year archive hash validity check was not executed (no `bun`).
