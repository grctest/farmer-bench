# Architecture boundary repair — v2 audit index

Read-only, source-verified analysis of FarmBench's module boundary enforcement and import graph. **No repository source, test, config, `lat.md/`, or documentation file was changed.** Every "fix" below is a text proposal for a later, explicitly authorized implementation pass.

## Scope and method

The audit follows `code-quality-prompts/11-architecture-boundary-repair.md`, with operator overrides:

- Output root is `code-quality-v2/architecture-boundary-repair/`; `code-quality/` was not written to.
- Analysis only: imports were derived by reading source files with Read/Grep/Glob and the fast `lat_*` tools. Command-based validation was **intentionally skipped per operator instruction** (see `step-6-validation.md`).
- Prior audit in `code-quality/architecture-boundary-repair/` was used only as a light cross-check; every edge below was re-read from the current tree. Line numbers are current-tree line numbers and differ from that report where code drifted.

## Deliverables

| File | Contents |
|---|---|
| `step-1-collect-violations.md` | Every offending import edge collected by reading source, with exact `file:line`; the authoritative gate rules. |
| `step-2-classify-edges.md` | Layer violation vs runtime cycle vs unwired module; drift discovered since the prior audit. |
| `step-3-apply-sanctioned-fixes.md` | Proposed leaf extractions, context injection, and gate changes (text only, before/after). |
| `step-4-preserve-contracts.md` | Barrel/public-export, tool-order, tick-order, and hash-shape preservation plan. |
| `step-5-update-documentation.md` | `@lat:` backlinks and `lat.md/` wiki links that must move with each symbol. |
| `step-6-validation.md` | Intended gates and expected outcomes; states plainly that no commands were run. |
| `before-after-import-graph.md` | Verified BEFORE graph and proposed AFTER graph derived from imports. |
| `findings-and-fixes.md` | Severity-ranked findings with exact files, symbols, concrete fixes, and evidence; in-scope vs out-of-scope blockers separated. |

## Headline result

The four source edge families flagged by the gate's own TODO (`scripts/check-architecture.ts:13-17`) are all **still present**: `settings → runner`, `tools → runner/season`, `providers/season → cli`, and `persistence → runner/engine`. Two script-level fixes appear to have landed since the prior audit (dynamic-import edges are now seen by the cycle gate; the orphan gate covers all five implementation layers), but the layer-direction gate is still engine-only, and its rule helper cannot classify cross-cutting or root-level files at all — so extending the gate as previously proposed would still leave most of those edges invisible.

See `findings-and-fixes.md` for the ranked findings and the top remaining gaps.
