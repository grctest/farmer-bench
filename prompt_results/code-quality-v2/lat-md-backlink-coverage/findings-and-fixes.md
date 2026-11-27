# Findings and fixes — lat.md backlink coverage (analysis only)

Severity-ranked, file/symbol-level proposals derived from current source on 2026-11-27. Every "Fix" is text-only for a separately authorized implementation pass; no source, test, config, `lat.md/`, README or generated file was edited.

## Summary

| ID | Severity | Finding |
|---|---|---|
| L-01 | High | Named lifecycle/benchmark anchors `facade.ts#snapshot`, `orchestration.ts#orchestrateSeason`, `tick.ts#assertSameSystemSet`, `gates.ts#evaluateValidityGates` have no adjacent `// @lat:`. |
| L-02 | High | 185 whole-file `[[src/…]]` links exist; several sit in prose that names a concrete symbol (e.g. `architecture.md:7` names `createRun`/`endPhase`/`snapshot`). |
| L-03 | Medium | Envelope / result-code anchors (`invokeToolCore`, `isSuccessfulEnvelope`, `isFailedEnvelope`, `canonicalToolCode`) are described in prose but lack source backlinks. |
| L-04 | Medium | `navigation.md` cannot reach those symbols in one hop from a task description. |
| L-05 | Low | 6,624 of 7,730 exported declarations have no adjacent backlink; most are schema/config bags and are not anchors — do **not** mass-add links. |
| L-06 | Info | `lat check` passes; it cannot detect specificity or anchor gaps. `bun run check` blocked (no `bun`). |

## L-01 — High — missing anchor backlinks

**Evidence (source-verified).** `engine/facade.ts:385` `export function snapshot` is preceded by a JSDoc-free gap; the `@lat:` at :364 belongs to `navSnapshot` (:372). `season/orchestration.ts:177` `orchestrateSeason` is preceded only by its own JSDoc; the `@lat:` at :36-37 attaches to `AttemptManifest`. `engine/tick.ts:113` `assertSameSystemSet` and `validity/gates.ts:188` `evaluateValidityGates` have descriptive JSDoc but no `@lat:`.

**Fix (proposed, not applied).**
- `src/farmbench/engine/facade.ts` immediately above `snapshot` (:385): add `// @lat: [[design-decisions#Design decisions#Immutable state]]` (that section already describes the identity cache at `lat.md/design-decisions.md:31-33`).
- `src/farmbench/season/orchestration.ts` immediately above `orchestrateSeason` (:177): add `// @lat: [[scoring#Scoring and benchmark#Season orchestration]]`.
- `src/farmbench/engine/tick.ts` above `assertSameSystemSet` (:113): add `// @lat: [[design-decisions#Design decisions#Comparability contracts]]`.
- `src/farmbench/validity/gates.ts` above `evaluateValidityGates` (:188): add `// @lat: [[validity#Publication gates]]` (verify the exact section alias with `lat locate` before applying).
- Do not move or duplicate the existing `navSnapshot` / `AttemptManifest` backlinks.

## L-02 — High — whole-file links where prose names a symbol

**Evidence (source-verified).** 185 `[[src/…]]` links without a fragment. `lat.md/architecture.md:7` links `[[src/farmbench/engine/facade.ts]]` while the sentence is about the run-lifecycle boundary; `lat.md/architecture.md:13` links `[[scripts/check-architecture.ts]]` while naming `LAYER_ORDER`, `LAYER_RANKS`, `forbiddenSegmentsFor` and `isForbiddenImport` — all confirmed to exist at `scripts/check-architecture.ts:19`, `:33`, `:84`, `:93`.

**Fix (proposed, not applied).** Replace with `[[src/farmbench/engine/facade.ts#createRun]]`, `#endPhase`, `#snapshot`; `[[scripts/check-architecture.ts#LAYER_ORDER]]`, `#forbiddenSegmentsFor`, `#isForbiddenImport`; and similarly for `scripts/check-security.ts#auditSecurity` (:43), `scripts/check-golden-updates.ts#validateGoldenUpdate` (:18). Keep whole-file links only in `lat.md/api-barrels.md`, where the section is about export surfaces rather than individual symbols.

## L-03 — Medium — tool-surface anchors lack backlinks

**Evidence (source-verified).** `runner/dispatcher.ts#invokeToolCore` (:915) holds the six guard sequence; `isSuccessfulEnvelope` (:353) / `isFailedEnvelope` (:360) are the envelope type guards; `tools/tool-codes.ts#canonicalToolCode` (:897) is the alias normalizer named in `lat.md/error-model.md:21`. None has an adjacent `@lat:`.

**Fix (proposed, not applied).** Add one backlink each: `invokeToolCore` → `[[simulation#Phase clock]]` (verify exact alias); the two envelope guards → `[[error-model#Error model#Tool result codes]]`; `canonicalToolCode` → same section. Keep existing `invokeTool` (:832) backlink unchanged.

## L-04 — Medium — navigation reachability

**Evidence.** `lat.md/navigation.md:11-69` names `endPhase`, `runTick`, `TOOL_REGISTRY`, `invokeTool`, `scoreFarmRun`, `orchestrateSeason`, `openRunStore`, `runProviderDay`, `loadCatalogBundle` — but not the L-01/L-03 symbols.

**Fix (proposed, not applied).** Add the specific symbols listed in [step-5-navigation.md](step-5-navigation.md) to the existing task-family paragraphs; do not create new sections.

## L-05 — Low — do not mass-add backlinks

**Evidence.** 6,624 exports without adjacent `@lat:`; `CONTRIBUTING.md:36-42` asks for near-100% *comment* coverage, not backlink coverage. Many unlinked exports are catalog schemas (e.g. `catalog/calendar.ts:16 CalendarCheckpointSchema`) with no architectural role.

**Fix (proposed).** None in this pass. Restrict backlink work to symbols named by `lat.md/` prose or by the prompt's anchor list.

## L-06 — Info — validator limits and environment blockers

`lat check` passed (CLI, exit 0); it does not check link specificity. `bun run check` was not run: `bun` is absent from the shell. The `lat_check` tool reported an undifferentiated failure while the local CLI passed — no doc was edited to reconcile it.

## Out-of-scope / environment blockers

- **B-01 (blocker):** `bun` missing → `bun run check`, `bun run lint`, `bun run types`, `bun run test`, CLI probes not executed. No runtime probe is claimed.
- **B-02 (note):** prior audit folders under `prompt_results/code-quality-v2/` were not used as evidence; all findings above were re-derived from current files.
