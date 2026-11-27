# Findings and fixes — documentation-state reconciliation (analysis only)

Severity-ranked from current source on 2026-11-27. No repository file was edited; each fix is proposed documentation text for a later, separately authorized pass. No gate was loosened and no test was deleted.

| ID | Severity | Finding |
|---|---|---|
| D-01 | High | `lat.md/design-decisions.md:57` claims `evaluateValidityGates` returns V1–V10; source omits V10 unless `evidence.v10` is supplied (`validity/gates.ts:232-235`). |
| D-02 | High | `lat.md/cli-and-operations.md` / `cli-commands.md` omit `persistScoredRun` (`cli/commands/run.ts:76-140`), so the docs understate what a scripted run does. |
| D-03 | Medium | `lat.md/testing-readiness.md:5,9` treats generated audit folders and prompt counts as documentation; violates the AGENTS.md snapshot rule. |
| D-04 | Info | No stale claim found in `README.md:3-48`: partial-benchmark, no-op, scripted-driver and N×M caveats are accurate. |
| D-05 | Medium (environment-adjacent) | Faithful reimplementation of `check-function-length.ts`: 12 functions exceed 800 lines → `bun run function-size` would fail. |
| D-06 | Medium (environment-adjacent) | Faithful reimplementation of `check-file-length.ts`: 2 new oversized files under `prompt_results/agent-extra-readiness/.../evidence/` (not covered by `AUDIT_OUTPUT_PREFIXES`) and 2 source files grown 1 line past baseline → gate would fail. |

## D-01 — High — V10 described as unconditional

**Evidence (source-verified).** `lat.md/design-decisions.md:57`: "returns a result per gate V1 through V10". `src/farmbench/validity/gates.ts:188-236` builds an array of nine `gate(...)` calls and spreads V10 only when `evidence.v10 !== undefined`. `validityReleaseReport` (:250) then tests `results.every(...)`.

**Fix (proposed).** Rewrite the sentence as in [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md): always V1–V9, V10 only with ranked-sample evidence; omitting V1–V9 fails closed but omitting V10 removes that check. Do not change `gates.ts` and do not claim publication is blocked by a missing V10 section.

## D-02 — High — scored-run persistence absent from CLI docs

**Evidence (source-verified).** `src/farmbench/cli/commands/run.ts:76` `persistScoredRun` writes opening snapshot (`writeSnapshot`), terminal commit (`commitPhase` with kind `scored_run_completion`), score (`scoreRunAtStop`), run manifest (`writeRunManifest`) and archive (`writeRunArchiveManifest`). It is called at :305-322 for `driver === 'scripted_farm_year'` only. Failures are caught and logged as `warn` (:316-321), leaving the CLI result envelope and exit code untouched. `README.md:33` correctly limits the "no scored archive" statement to the **no-op** run.

**Fix (proposed).** Add the sentence and `[[src/farmbench/cli/commands/run.ts#persistScoredRun]]` link described in step 3. Do not imply the no-op driver persists anything, and do not change the warning semantics in source.

## D-03 — Medium — audit artifacts inside the graph

**Evidence (source-verified).** `lat.md/testing-readiness.md:5` cites `testing-readiness/README.md` and `testing_prompts/README.md`; :9 cites `prompts/testing_prompts/README.md` and `prompt_results/testing-readiness/<test>/`. AGENTS.md says `lat.md/` is "a focused snapshot of the current implemented state, not a journal/changelog" and that proposals/future work belong outside it.

**Fix (proposed).** Replace the audit-inventory paragraphs with a short implemented-state paragraph retaining the source-verified guard facts at :17 and :23 (e.g. `engine/events.ts#scoreEventResponse` is advisory and never folded into score). Remove folder paths and counts; keep section headings only if they still have content; update `lat.md/lat.md:64` if the topic is renamed. Do not edit the audit folders themselves.

## D-04 — Info — README is accurate

**Evidence.** README:3-7 labels the benchmark partial and the scripted driver a regression tool; :48 states adapters are not integrated into complete N×M evaluation; :33 scopes "no scored run archive" to the no-op command. All consistent with source. **Fix:** none; preserve these caveats.

## D-05 — Medium — function-size gate would fail

**Evidence.** Faithful AST reimplementation of `scripts/check-function-length.ts` (MAX 800, empty exception maps, `getStart()/getEnd()` line span) over 616 files: `engine/crop-completion.ts#applyHarvestCompletion` 1193, `tools/registry/machinery.ts` anonymous 1039, `tools/registry-work-order-activation.ts#activateOperationWorkOrder` 1022, plus 9 more; `OVER_800=12`. The canonical `bun run function-size` could not be executed (`bun` missing), so this is a static finding, not a runtime probe.

**Fix (proposed).** Owners of the function-size refactor should split those functions; do not raise `MAX_FUNCTION_LINES` or populate exception maps. This audit does not edit source.

## D-06 — Medium — file-size gate would fail

**Evidence.** Faithful reimplementation of `scripts/check-file-length.ts` (1500-line cap, `scripts/file-size-baseline.json`, same `git ls-files` filter): 2 NEW oversized files — `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json` (1558) and `.../probe-seed1.raw.txt` (1560) — plus `src/farmbench/engine/observe-alerts.ts` 2375>2374 and `src/farmbench/engine/observe-views.ts` 3467>3466.

**Fix (proposed).** Extend `AUDIT_OUTPUT_PREFIXES` in `scripts/check-file-length.ts` to cover `prompt_results/...` audit evidence, and have the owning refactor shrink or deliberately rebaseline the two source files. Do not delete audit artifacts from other agents' folders and do not loosen the cap.

## Blockers

- **B-01:** `bun` not installed → `bun run check` and all CLI probes not executed. No runtime probe claimed.
- **B-02:** no source, gate, test, `lat.md/`, README, plan, generated file or audit folder was edited; all fixes are proposals only.
