# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT` | yes | yes | yes | `appendArchiveEntry` → `applyMemoryPatch` / `clearScratchpad`; `state/invariants.ts` bounds check |
| `src/farmbench/engine/memory.ts#paginateMemoryArchive` | yes | yes | yes | `tools/registry/memory.ts#readMemory` → `get_memory` handler |
| `src/farmbench/engine/memory.ts#applyMemoryPatch` | yes | yes | yes | `tools/registry/memory.ts#memoryToolEntries` (`update_memory`) |
| `src/farmbench/engine/memory.ts#parseMemoryPatch` | yes | yes | yes | `tools/registry/memory.ts#memoryToolEntries` (`update_memory`) |
| `src/farmbench/engine/memory.ts#clearScratchpad` | yes | yes | yes | `runner/phase-advance.ts#clearRunScratchpad` → `advanceSessionPhase` |
| `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` | yes | yes | yes | `writeSnapshotImpl` → `run-store.ts#commitPhaseImpl` → `commitPhase` → `commitSessionPhase` |
| `src/farmbench/tools/registry/memory.ts#memoryToolEntries` | yes | yes | yes | `tools/registry.ts#TOOL_REGISTRY` (`get_memory`, `update_memory`) |
| `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST` | yes | yes | yes | `readToolArgKeys` used when building read-tool schemas |
| `src/farmbench/tools/registry.ts#validationSchemaFor` | yes | yes | no (module helper) | `TOOL_REGISTRY` → `validationInputSchema` |
| `src/farmbench/runner/reflection.ts#recordReflectionActivity` | yes | yes | yes | `runner/dispatcher.ts` and `phase-advance.ts#advanceSessionPhase` |
| `src/farmbench/runner/reflection.ts#recordMemoryWriteActivity` | yes | yes | yes | `runner/dispatcher.ts` (`update_memory` branch), gated by `memoryWriteCountsAsReflection` (default false) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/agent-memory.md#Archival` | yes |
| `lat.md/agent-memory.md#Updates and patches` | yes |
| `lat.md/agent-memory.md#Scratchpad lifecycle` | yes |
| `lat.md/engine-support.md#Memory and physics` | yes |
| `lat.md/runner-internals.md#Phase control and reflection` | yes |

## Fixed-seed (`--seed 1`) probe summary

All probes load the real catalog, start from `createRun({ seed: '1', catalog })`
and, where applicable, use `createSession`/`invokeTool` from
`src/farmbench/runner/dispatcher.ts`.

| Probe | Result |
|---|---|
| `probe-01-archive-recall-and-patch.seed1.ts` | Engine/archive semantics correct: `overwritten`/`deleted` reasons, day-1 stamps, identical rewrite no churn, mixed forms rejected. Dispatcher rejects `get_memory {archive:true}`, `{section}`, `{entry_id}`, `{action:'recall', refs}`, `limit>25`, and `update_memory {deleteSection}`, `{scratchpad}`, `{confirm_delete}` with `VALIDATION_ERROR`. Direct handler calls with the same args return `OK`. |
| `probe-02-archive-overflow.seed1.ts` | 1,005 writes → 1,000 retained, oldest `plan-4`, newest `plan-1003`, `archiveOverflowCount: 4`; archive paging is gapless; dispatcher archive read is rejected; default read returns all 1,000 archived values. |
| `probe-03-scratchpad-lifecycle.seed1.ts` | Within-day phases keep scratchpad; `advance_one_day` clears it and archives under `notes`/`scratchpad` with `reason:'deleted'` (stamp day 2); reflection window keeps it and `end_day` clears it on close; `update_memory` alone leaves `reflectionEligible:false`; `end_day` at morning returns `NOT_IN_REFLECTION`. |
| `probe-04-persistence.seed1.ts` | Phase commit writes `memory_snapshot`; section, structured entry and archive all persist and are readable after restoring a session from the persisted state. |
| `probe-05-confirm-delete-deadend.seed1.ts` | Bulk delete (>3 entries) returns `CONFIRM_REQUIRED`; the confirming call with `confirm_delete:true` returns `VALIDATION_ERROR` and nothing is deleted. |

## Known verification limits

- **No full 365-day live dispatcher run.** One simulated day costs roughly
  10 s+, so the 365-day/1,460-tick year was not executed here; the memory
  contract was probed with fixed-seed `--seed 1` sessions and short phase
  advances plus source verification.
- **Committed seed-1 reference artifact is not archival evidence.** The
  committed `docs/reference/scripted-year-baseline.json` records seed-1
  outcome, opening/terminal NAV and final state hash only; it contains no
  memory sections, entries, archive or overflow trace. Year-scale claims about
  archival memory therefore rest on the engine source and the seed-1 probes.
- No live model/provider was invoked. No gates, golden files, catalogs,
  config, `src/`, tests or `lat.md` were modified.

---

## Post-implementation verification (2026-12-30)

All findings were re-verified against the fixed tree. Original 2026-12-29
evidence above is retained; post-fix probe outputs live in `probes/post-fix/`.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/tools/memory.test.ts` | **pass** — 15 pass / 0 fail (includes three new dispatcher-contract tests) |
| `bun test tests/unit/runner/memory-scratchpad.test.ts` | **pass** — 3 pass / 0 fail (archive stamps now day 1) |
| `bun test tests/unit/runner/memory-limits-archive.test.ts tests/unit/tools/schema-surface.test.ts tests/unit/tools/tool-arg-keys.test.ts tests/unit/tools/registry-schemas.test.ts tests/unit/tools/read-tool-arg-parity.test.ts` | **pass with one pre-existing failure** — 17 pass / 1 fail (`get_field_status` 17 properties > 16, unrelated to memory) |
| `bun test tests/unit/runner/injection-evidence.test.ts` | **pass** — 2 pass / 0 fail |
| `bunx biome check --write src/farmbench/tools/registry/memory.ts src/farmbench/runner/phase-advance.ts tests/unit/tools/memory.test.ts tests/unit/runner/memory-scratchpad.test.ts` | **pass** — 4 files checked, formatting fixed |
| `lat check` | **ran** — 238 pre-existing repo-wide errors; no error names `agent-memory`, `phase-advance`, or `registry/memory` |
| `bun run api:check` | **pass** — `public API manifest matches 1111 exports` |
| `bun run types` | **blocked in this environment** — `tsc --noEmit` over the whole repo exhausted the ~4.1 GB Node heap and aborted (`FATAL ERROR: JavaScript heap out of memory`) after ~17 min. A scoped `tsc` over the two touched source files (`registry/memory.ts`, `phase-advance.ts`) completed and reported no errors in either; the only errors were pre-existing ones in unrelated engine files (`invariants-extra.ts`, `invariants.ts`, `water-operations.ts`, `weather.ts`). |
| post-fix probes (see below) | **pass** — all five scripts exit 0 |

### Post-fix probe outputs

Run with:
```
bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-0N-*.seed1.ts
```
(outputs recorded in `probes/post-fix/probe-0N-*.seed1.out`):

| Probe | Post-fix result |
|---|---|
| `probe-01` | `get_memory` schema exposes `action, archive, cursor, entry_id, limit, refs, section`; `update_memory` exposes `confirm_delete, deleteSection, patch, scratchpad, section, value`. Dispatcher: archive, filtered section, entry-id, section page, recall and `limit: 50` all `OK`; `deleteSection`, `scratchpad`, structured `confirm_delete` all `OK`; mixed forms still `MEMORY_SCHEMA_VIOLATION`. Default read `hasArchive: false`. |
| `probe-02` | 1,005 writes → 1,000 retained, overflow 4; dispatcher archive read `OK`; default read `includesWholeArchive: false`. |
| `probe-03` | `end_day` outside reflection → `NOT_IN_REFLECTION`; `advance_one_day` clears and archives with `archivedAt: {yearIndex: 0, day: 1}`; reflection close also stamps day 1; `update_memory` does not count as reflection. |
| `probe-04` | Persistence round-trip unchanged: sections, entries and archive all restore; handler archive page `OK`. |
| `probe-05` | Bulk delete returns `CONFIRM_REQUIRED`; retry with `confirm_delete: true` returns `OK` and deletes the four entries. |

### New regression tests

- `tests/unit/tools/memory.test.ts` → `memory tool dispatcher contract`:
  - `get_memory reaches archive pages, filters, ref recall and larger limits`
  - `update_memory reaches scratchpad, deleteSection and confirm_delete`
  - `default get_memory omits the archive and reports its length`
- `tests/unit/tools/memory.test.ts` → `get_memory tool`:
  - `default read omits the archive and reports its length` (replaces the stale full-state identity assertion)
- `tests/unit/runner/memory-scratchpad.test.ts`: archive day expectation updated to the pre-advance day; round-limit test updated to `MAX_REFLECTION_ROUNDS`.

### Remaining limits

- Full 365-day live dispatcher run was still not executed (same cost limit as
  the 2026-12-29 audit).
- No live model provider was invoked.
