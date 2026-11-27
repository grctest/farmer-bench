# File-size modularization — analysis-only audit (v2)

Read-only audit of FarmBench's module structure against the 1,500-line file gate. Every fix in this folder is a **text proposal** in [findings-and-fixes.md](findings-and-fixes.md) and [step-3-planned-split-map.md](step-3-planned-split-map.md); no source, test, config, `lat.md/`, or generated file was changed.

## Deliverables

| File | Purpose |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Measured inventory of every file at/over 1,500 lines and the near-ceiling watchlist |
| [step-2-choose-seams.md](step-2-choose-seams.md) | Domain seams, leaf modules, and dependency-direction constraints |
| [step-3-planned-split-map.md](step-3-planned-split-map.md) | Exact proposed file boundaries, symbol moves, and hub re-exports |
| [step-4-apply-and-reexport.md](step-4-apply-and-reexport.md) | Text-only application procedure, barrel/link/backlink migration |
| [step-5-keep-gates-green.md](step-5-keep-gates-green.md) | Gate sequence and hazards for a future implementation |
| [step-6-validation.md](step-6-validation.md) | Validation contract (behavior/API/reachability unchanged) |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with concrete before/after fixes and evidence |
| [validation-evidence.md](validation-evidence.md) | Raw outputs of the read-only checks actually run |

## Scope and method

- Prompt: `code-quality-prompts/07-file-size-modularization.md`, followed exactly except the output root is `code-quality-v2/file-size-modularization/`.
- Design docs read first: `lat.md/{testing,scripts-and-tooling,architecture,design-decisions,api-barrels,public-api,code-quality-improvements,state-seams,engine-support,simulation,tool-catalog,tool-plumbing}.md`, `README.md`, `CONTRIBUTING.md`.
- Sources verified with an AST-based symbol map over the 12 oversized source files plus direct `wc -l`, `grep`, `lat`/`bun` probes.
- Prior audit at `code-quality/file-size-modularization/` was consulted only as a cross-check; its line counts are stale and it missed four oversized source files (see F-05, F-08, F-11, F-12).

## Severity summary

- **Critical:** none (no behavior or API defect; gates are green on the unchanged tree).
- **High (5):** `engine/observe-views.ts`, `tools/registry/finance.ts`, `tools/registry/advanced-systems.ts`, `runner/dispatcher.ts`, `engine/scheduler/index.ts`.
- **Medium (9):** five further file splits + ratchet/baseline/link hazards.
- **Low (2):** stale prompt examples; near-ceiling watchlist.
- **Info (1):** gate results and environment blockers.

## Headline result

Twelve source `.ts` files exceed 1,500 lines and all twelve are already accepted in `scripts/file-size-baseline.json` at their exact current size, so `file-size` is green while the modularity debt persists. The single largest (`engine/observe-views.ts`, 2,088 lines) also contains a 758-line function inside the 800-line `function-size` cap. No split has landed since the earlier audit; four over-ceiling files are not covered by that report at all.
