# Findings and fixes — lat.md backlink coverage (analysis only)

Severity-ranked from a fresh read of current source and `lat.md/` on 2026-11-28. No source, test, config, `lat.md/`, README or generated file was edited; every fix below is text-only for a separately authorized pass.

| ID | Severity | Status | Finding |
|---|---|---|---|
| L-01 | Medium | **Partially resolved** | `snapshot` gained its backlink; `orchestrateSeason`, `assertSameSystemSet`, `evaluateValidityGates` still lack adjacent `@lat:`. |
| L-02 | Low | **Partially resolved** | The `architecture.md` examples are now narrow symbol links; 217 whole-file links remain, mostly legitimate barrels/artifacts. |
| L-03 | Medium | Open | `invokeToolCore`, `isSuccessfulEnvelope`, `isFailedEnvelope`, `canonicalToolCode` are described in prose but have no backlink. |
| L-04 | Low | Open | `navigation.md` does not expose five anchors as one-hop symbol links. |
| L-05 | Info | Open by design | Do not mass-add backlinks; most unlinked exports are schemas/config bags. |
| L-06 | Info | Open | `lat check` CLI passes; `lat_check` wrapper disagrees; `bun run check` unavailable. |

## Previously reported, now fixed

- **L-01 (snapshot)** — `src/farmbench/engine/facade.ts:385` now has `// @lat: [[design-decisions#Design decisions#Immutable state]]`. Does not reproduce. [source-verified]
- **L-02 (architecture.md)** — `lat.md/architecture.md` now links `#createRun`, `#endPhase`, `#snapshot`, `#LAYER_ORDER`, `#LAYER_RANKS`, `#forbiddenSegmentsFor`, `#isForbiddenImport`, `#orchestrateSeason`. The named examples no longer reproduce. [source-verified]

## L-01 — Medium — remaining lifecycle/benchmark anchors

**Evidence [source-verified].** `season/orchestration.ts:173-177` and `engine/tick.ts:109-113` have descriptive JSDoc but no `// @lat:`; `validity/gates.ts:189` likewise.

**Fix (proposed).** Add the three backlinks listed in [step-2-section-coverage.md](step-2-section-coverage.md), each immediately above its declaration. Do not move existing backlinks.

## L-02 — Low — residual whole-file links

**Evidence [source-verified].** `lat.md/scripts-and-tooling.md:13,35` and `lat.md/testing.md:27,43` still link `[[scripts/check-security.ts]]` / `[[scripts/check-golden-updates.ts]]` in prose that describes a specific validator.

**Fix (proposed).** Narrow only where a stable exported symbol is named; retain whole-file links in `api-barrels.md`, `public-api.md`, and for JSON catalog artifacts.

## L-03 — Medium — tool-surface anchors

**Evidence [source-verified].** `runner/dispatcher.ts:917` `invokeToolCore`, `:354` `isSuccessfulEnvelope`, `:361` `isFailedEnvelope`, and `tools/tool-codes.ts:897` `canonicalToolCode` carry JSDoc only. `lat.md/error-model.md` names canonicalization in prose.

**Fix (proposed).** One backlink each, per [step-2-section-coverage.md](step-2-section-coverage.md). Keep `invokeTool`'s existing link untouched.

## L-04 — Low — navigation reachability

**Evidence [source-verified].** `navigation.md` exposes 11 narrow links but not `snapshot`, `assertSameSystemSet`, `evaluateValidityGates`, `invokeToolCore`, `canonicalToolCode`.

**Fix (proposed).** Add them to the existing run-lifecycle, benchmark, and tool task-family paragraphs.

## L-05 / L-06 — Info

No mass-add. `lat check` CLI exit 0; wrapper tool disagrees; `bun` unavailable so the aggregate gate was not run. [runtime-probed]
