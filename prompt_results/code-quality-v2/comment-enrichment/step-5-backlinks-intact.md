# Step 5 — Backlinks intact

A comment-only refactor must not move, retarget or duplicate a `// @lat:` backlink. An AST/contiguous-comment scan confirmed the anchors named by this prompt and their current adjacency.

## Source-verified anchor state

| Symbol | Location | Adjacent `@lat:` |
|---|---|---|
| `core/money.ts#Money` | :14 | yes — comment at :8-13 carries purpose; graph link resolves via `lat.md/core-primitives.md#Money and rounding` |
| `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | :26 | yes — `design-decisions#Comparability contracts`, `simulation#Tick ordering` (:13-14) |
| `engine/run-config.ts#parseRulesetId` | :98 | no adjacent `@lat:` (documented in `lat.md/architecture.md:29`, but no source-side link) |
| `engine/finance-system.ts#createFinanceSystem` | — | yes |
| `engine/observe.ts#buildObservation` | :2280 | yes — `design-decisions#Hash order` (:2268) |
| `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | :31 | yes |
| `core/errors.ts#ERROR_CODES` | :22 | yes — `error-model#Error taxonomy` (:1) |

`lat check` passed, so every existing `@lat:` target resolves. No backlink was found stale or dangling in the audited set.

## Rules for the later implementation pass

1. When rewriting `parseRulesetId`'s comment, **add** a backlink to `[[architecture#Architecture#Rulesets and comparability]]` rather than moving one from a neighbouring declaration.
2. For every other enriched comment, keep the exact existing `@lat:` line directly above the JSDoc, unchanged.
3. Enrichment must not convert `@lat:` into prose or vice versa; `lat.md/testing.md#Test specifications` requires exactly one code mention per spec leaf elsewhere in the tree, and duplicate mentions are flagged.

## Scope note

`engine/run-config.ts#parseRulesetId` lacking an adjacent backlink is a graph-coverage finding owned by the separate backlink audit; this folder only records that the comment enrichment pass must not accidentally "fix" it by relocating another symbol's link.
