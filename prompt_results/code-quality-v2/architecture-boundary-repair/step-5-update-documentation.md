# Step 5 — Update documentation (proposed backlink moves)

Every relocation in step 3 requires moving the narrow `@lat:` source backlink and any `lat.md/` wiki link to the new symbol home, keeping link specificity narrow. Text proposals only; `lat.md/` and source were not edited.

## `@lat:` source backlinks

- `src/farmbench/cli/args.ts:20` — `// @lat: [[cli-and-operations#CLI and operations#Command surface]]` sits above `parseCliOptions` (`:27`). When the primitives move to `core/cli-args.ts`, the backlink must travel with `parseCliOptions` to the leaf; `cli/args.ts` remains a barrel and should not claim ownership of the moved symbol.
- `src/farmbench/runner/run-provenance.ts:24` — `// @lat: [[runner-internals#Runner internals#Results and provenance]]` sits above `RunProvenance` (`:26`). The `runProvenanceFromState` leaf (`engine/provenance-shared.ts`) needs its own narrow backlink; the runner owner keeps the one for the names it retains.
- `src/farmbench/runner/stance.ts:1`, `runner/perturbation.ts:29`, `runner/observability.ts:180` — these backlinks attach to owner behavior (`stancePromptLine`, `PERTURBATION_PROFILES`, `applyObservability`) that stays in runner; do not move them with the extracted primitives. Add a narrow backlink on `core/run-vocabulary.ts` for the moved vocabulary if a spec covers it.

## `lat.md/` wiki links to repoint

| Current link | New target after proposal |
|---|---|
| `lat.md/cli-and-operations.md:11` — `[[src/farmbench/cli/args.ts#parseCliOptions]]` | `[[src/farmbench/core/cli-args.ts#parseCliOptions]]` |
| `lat.md/runner-internals.md:47` — `[[src/farmbench/runner/stance.ts#STANCES]]` | `[[src/farmbench/core/run-vocabulary.ts#STANCES]]` |
| `lat.md/runner-internals.md:41` — `[[src/farmbench/runner/results.ts#createRunResultRecord]]` | `[[src/farmbench/persistence/run-result-record.ts#createRunResultRecord]]` |
| `lat.md/runner-internals.md:41` — `#buildResultProvenance`, `#verifySealedRunResultRecord` | keep on `runner/results.ts` (owner behavior stays) |
| `lat.md/provenance-integrity.md:23,35` — `[[src/farmbench/runner/results.ts#buildResultProvenance]]`, `#resultProvenanceFingerprint`, `#verifySealedRunResultRecord`, `#ResultProvenanceSchema` | keep on `runner/results.ts`; add `[[src/farmbench/engine/provenance-shared.ts#runProvenanceFromState]]` where the getter is described |
| `lat.md/design-decisions.md:59` — leaf list in `Cycle-free module graph` | append the new leaves (`core/run-vocabulary.ts`, `core/cli-args.ts`, `engine/provenance-shared.ts`, `persistence/season-manifest-read.ts`, `persistence/run-result-record.ts`, `engine/clock-shared.ts`) and keep the existing narrow links |

## Sections whose prose must change with the gate

- `lat.md/architecture.md:11` — already states the desired direction (`catalog → engine → tools/runner → providers/season`, persistence below engine); no rewrite needed, but once the gate is generalized, point the "architecture gate script" phrase at the full-table behavior instead of the engine-only check.
- `lat.md/scripts-and-tooling.md:11` — "enforces dependency direction"; update after full-table enforcement (`:17` for cycle gate, if any dynamic-import wording is added).
- `lat.md/testing.md:33-35` — "enforces the engine-to-runner dependency direction"; update to the generalized direction and the widened unit-test scope.
- `CONTRIBUTING.md:54-58` — "engine/** must not import ..."; retain that rule and add the newly enforced non-engine direction once it is real.
- `README.md:48` — `bun run check` description already lists architecture/orphan/cycle gates; no change required for a pure relocation.

## Link specificity

Per the AGENTS.md syntax primer, link the narrowest symbol that represents the moved behavior (e.g. `[[src/farmbench/core/run-vocabulary.ts#isStance]]`), not the whole file, and do not leave a wiki link pointing at a name that no longer exists in its original owner unless the owner re-exports it. Re-exports keep old links valid at runtime, but documentation should name the owning leaf.
