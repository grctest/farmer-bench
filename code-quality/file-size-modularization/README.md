# File size & modularization — read-only analysis

This folder is a **source-verified, analysis-only audit** of FarmBench's module sizes and
split seams, produced per `code-quality-prompts/07-file-size-modularization.md` (whose
"ANALYSIS ONLY — READ-ONLY AUDIT" banner governs every step). **No repository file was
changed.** All "apply / split / move / re-export" language in the prompt is recorded here
as a *proposal* with exact file, symbol, line range, and evidence, to be implemented only
after a separate, explicit operator request.

## Role and contract

Senior-engineer module split with a **zero-behavior-change** contract:

- follow existing domain seams (catalog → engine → tools/runner → providers/season);
- move symbols into sibling/leaf modules, keep them reachable through the same barrel;
- never introduce a runtime import cycle or a new runtime dependency direction;
- never change physics, calibrated values, canonical system order, tool order, or the
  public API shape;
- fixed seed `--seed 1`; no live model provider was invoked.

## Index

| Document | Contents |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | `bun run file-size` inventory: eight over-ceiling source files, near-ceiling watchlist, and the responsibilities inside each oversized file. |
| [step-2-choose-seams.md](step-2-choose-seams.md) | Domain seams per file and the leaf modules / import-direction constraints that govern each split. |
| [step-3-planned-split-map.md](step-3-planned-split-map.md) | **Planned split map**: per-file new module boundaries, exact symbols with line ranges, and barrel re-exports that keep the public API identical. |
| [step-4-apply-and-reexport.md](step-4-apply-and-reexport.md) | Proposed application order (documented, not applied), re-export strategy, and `lat.md` wiki-link / `@lat` backlink migration list. |
| [step-5-keep-gates-green.md](step-5-keep-gates-green.md) | Current output of `orphans`, `unused-exports`, `cycles`, `arch`, `file-size`, `function-size` and the exact gate constraints a split must satisfy. |
| [step-6-validation.md](step-6-validation.md) | Validation evidence: `check`, golden, `reference:check`, `lat check`, with environment blockers recorded verbatim. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with Evidence / Effect / Fix at file and symbol granularity, plus a recommended fix order. |

## Headline result

Eight source files exceed the 1,500-line gate and all eight are already accepted in
`scripts/file-size-baseline.json` (the gate is a ratchet, so CI stays green while the debt
grows). The two worst are `src/farmbench/tools/registry/finance.ts` (2,077 lines) and
`src/farmbench/engine/observe-views.ts` (1,929 lines). Every structural gate that could be
run passed on the current tree; `reference:check` and golden pass when run sequentially.
`lat check` could not be made to pass in this environment (no `lat` CLI on `PATH`; the
`lat_check` tool returns only "Check failed" — see [step-6-validation.md](step-6-validation.md)).
