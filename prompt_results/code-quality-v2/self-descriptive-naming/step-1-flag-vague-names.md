# Step 1 — Flag vague names

An AST scan (616 non-artifact `.ts` files, TypeScript 6.0.3) flagged parameter and local names matching `data|info|value|val|flag|temp|tmp|result|res|obj|item` or single-letter identifiers. **1,271** hits; most are legitimate generic validators (`value: unknown` in catalog schema parsers) and are not candidates.

## High-signal candidates (source-verified, opened)

| Symbol / site | Name | Problem |
|---|---|---|
| `catalog/loader.ts:156` in `catalogFingerprint` | `const info` | Holds `fs.Stats` from `stat()`; name hides that only `mtimeMs` and `size` are used. |
| `runner/dispatcher.ts:619` `envelope` | param `ok: boolean` | Flag name does not state what is true; branch is on success/failure. |
| `runner/dispatcher.ts:622` `envelope` | param `data: TData` | Generic payload name; the value is the tool result body. |
| `runner/dispatcher.ts:779` `stripUndefinedValues` | param `value: unknown` | Recursive tree root; "value" is ambiguous against tree entries. |
| `runner/dispatcher.ts:841` `invokeTool.then` | local `result` | It is a `ToolEnvelope`, not an arbitrary result. |
| `engine/coop-system.ts:562` `coopOpportunityRelevance` | param `active: boolean` | Does not read as a predicate at the call site. |
| `engine/scoring.ts:483`, `:1194` | `result`, `item` | Context-specific locals in scoring folds. |

## Explicit non-candidates

`core/money.ts` and `core/units.ts` use `value` for generic numeric inputs to conversion/validation helpers; renaming these would add noise without carrying domain information. `lat.md/glossary.md` defines the authoritative vocabulary (`basis`, `haircut`, `zone`, `work order`, `season`, `attempt`, `manifest`), and none of the flagged names conflicts with it.

## Method note

The scan is a candidate generator, not a verdict. Each proposal below was checked against the function body so the new name does not overstate or narrow the symbol's job (prompt §4).
