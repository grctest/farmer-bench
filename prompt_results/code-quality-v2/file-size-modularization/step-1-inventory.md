# Step 1 — Inventory

The inventory is measured from current source, not copied from the prior audit. `bun run file-size` was attempted but is blocked by a repository-filesystem EIO/git-ownership problem (see [validation-evidence.md](validation-evidence.md)); an equivalent read-only line counter with retries was used instead. Its source-file results match `scripts/file-size-baseline.json` exactly.

## 1.1 Method

- Counter: `readFileSync` + `split(/\r\n|\r|\n/)` minus trailing newline, identical to `scripts/check-file-length.ts:60-65`.
- Scanned `src/`, `tests/`, `scripts/`, `docs/`; 1,690 text files read; 0 unreadable after retries.
- Cross-check: `wc -l` on every baselined source path (all 12 matched).

## 1.2 Files at or above the 1,500-line target (23 total)

### In scope — source `.ts` (12, all baselined)

| Lines | File | Baseline |
|---:|---|---|
| 2,088 | `src/farmbench/engine/observe-views.ts` | 2,088 |
| 2,019 | `src/farmbench/tools/registry/finance.ts` | 2,019 |
| 1,784 | `src/farmbench/tools/registry/advanced-systems.ts` | 1,784 |
| 1,648 | `src/farmbench/runner/dispatcher.ts` | 1,648 |
| 1,632 | `src/farmbench/engine/scheduler/index.ts` | 1,632 |
| 1,593 | `src/farmbench/tools/livestock/registry-livestock.ts` | 1,593 |
| 1,552 | `src/farmbench/validity/calibration.ts` | 1,552 |
| 1,535 | `src/farmbench/engine/weather.ts` | 1,535 |
| 1,529 | `src/farmbench/tools/registry-work-orders.ts` | 1,529 |
| 1,509 | `src/farmbench/catalog/source-register.ts` | 1,509 |
| 1,508 | `src/farmbench/tools/registry/machinery.ts` | 1,508 |
| 1,507 | `src/farmbench/engine/crop-completion.ts` | 1,507 |

Four of these (`scheduler/index.ts`, `weather.ts`, `machinery.ts`, `crop-completion.ts`) are **not** in the earlier audit — that report lists only eight source files. Its line counts also drifted: `observe-views.ts` was 1,929 (now 2,088, +159), `finance.ts` 2,077 (now 2,019, −58), `dispatcher.ts` 1,570 (now 1,648, +78).

### Out of scope — generated reference data (11 JSON, all baselined)

`docs/reference/tools.json` (2,240) and ten `docs/reference/tools/{field-work,scheduler}-*.json` files (1,501–1,584). These are generated artifacts, not reviewable source; the prompt's scope guardrail excludes generated files. No split is proposed for them.

## 1.3 Distinct responsibilities inside each oversized source file

| File | Responsibilities found (AST top-level scan) |
|---|---|
| `observe-views.ts` | Sales-slice builders (`:216-861`), observation context (`:909-1666`, 758 lines), observation tail (`:1668-2088`, 421 lines); 3 exported constants at `:3-12` |
| `finance.ts` | 20 money tools in one `financeToolEntries` array (`:152-2019`, 1,868 lines); `upcomingNamedDeadlines` (`:115-147`); already spreads 3 sibling leaves at `:100-102` |
| `advanced-systems.ts` | 20 independent tool definitions (`:84-1759`) aggregated at `:1763-1784`; negotiation/options/forward/ecosystem/read-out domains; imports existing `advanced-systems-negotiation.ts` at `:70` |
| `dispatcher.ts` | Published session/envelope types (`:221-352`), session lifecycle (`:355-578`), invocation helpers (`:584-793`), `invokeTool`/`invokeToolCore` (`:798-1528`, core = 648 lines), `availableTools`, `invokeBatch` (`:1557-1648`) |
| `scheduler/index.ts` | Qualification/cert constants + helpers (`:137-333`), `runScheduler` (`:343-839`, 497 lines), resume/preempt helpers (`:842-1144`), cost posting (`:1155-1249`), `createSchedulerSystem` (`:1259-1632`, 374 lines) |
| `registry-livestock.ts` | `manageLivestock` dispatch (`:99-202`), product-unit helpers (`:215-286`), four handlers: feed 275, collect 331, water 309, sell 320 lines (`:289-1574`), cull quote (`:1213-1244`) |
| `calibration.ts` | Revenue sweep (`:25-203`), taxonomy (`:206-308`), `CALIBRATION_BANDS` (`:309-1117`, 809 lines), band ops (`:1120-1289`), deviations (`:1295-1445`), evidence (`:1491-1552`); re-exports `calibration-coverage.ts` |
| `weather.ts` | Daily weather + wet chain (`:56-404`), humidity/validation/forecast (`:413-581`), field/climate regimes (`:584-1072`), frost/hail/drift (`:1067-1271`), forecast intervals + climate state (`:1279-1502`), solar anchor (`:1505-1526`); 4 `@lat` backlinks |
| `registry-work-orders.ts` | Hub-owned terminate/operation builders (`:83-419`) plus fertilizer (464 lines), spray (314), irrigate (100), winterise (98), terminate (34), activation (`:1447-1527`) |
| `source-register.ts` | `SOURCE_REGISTER` data (`:40-1314`, 1,275 lines), `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`, 89), types (`:3-32`), 5 validators (`:1412-1509`); 1 import only |
| `machinery.ts` | 8 tools in one array (`:180-1508`, 1,329 lines); `hire_contractor` alone spans ~`:888-1430` (~543 lines); 4 sibling leaves already imported at `:70-77` |
| `crop-completion.ts` | Variety/establishment helpers (`:114-423`), `applyPlantCompletion` (`:435-737`, 303), `applyHarvestCompletion` (`:740-1341`, 602), completion dispatcher (`:1344-1445`), `advanceFieldCrop` (`:1448-1507`) |

## 1.4 Near-ceiling watchlist (1,300–1,500 lines, not baselined)

28 source files, led by `engine/observe.ts` (1,500), `tools/registry/markets-specialty.ts` (1,497), `engine/observe-alerts.ts` (1,496), `tools/livestock/registry-livestock-husbandry.ts` (1,495), `tools/registry/labor.ts` (1,494), `runner/results.ts` (1,491), `tools/registry/storage.ts` (1,490), `runner/lifecycle-drivers.ts` (1,465), `tools/registry/observe.ts` (1,414), `engine/programs.ts` (1,308).

These are stop conditions: extracted code must go to new dependency-free leaves, not into one of them, or `file-size` will fail with a *new* oversized file.

## 1.5 Prompt examples are stale

`code-quality-prompts/07-file-size-modularization.md:37-39` names `engine/programs.ts`, `engine/worker-performance.ts`, and `engine/observe.ts`. Current counts are 1,308, <1,300, and 1,500 respectively — none exceeds the cap. Use §1.2 as the work list.
