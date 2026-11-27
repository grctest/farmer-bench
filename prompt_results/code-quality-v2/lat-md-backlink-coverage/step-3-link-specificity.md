# Step 3 — Link specificity (whole-file → narrow symbol links)

A scan of all non-test `lat.md/*.md` files found **185** wiki links of the form `[[src/path/to/file.ts]]` with no `#symbol` fragment. These resolve (lat check passed), but where the surrounding prose names a concrete function, class, constant or method, the prompt requires the narrowest relevant source-symbol link.

## Representative cases (source-verified prose)

| Doc / line | Prose names | Current link | Narrower target present in source |
|---|---|---|---|
| `lat.md/architecture.md:7` | run-lifecycle boundary | `[[src/farmbench/engine/facade.ts]]` | `facade.ts#createRun` (:96), `#endPhase` (:268), `#snapshot` (:385) |
| `lat.md/architecture.md:7` | tool-invocation boundary | `[[src/farmbench/runner/dispatcher.ts]]` | `dispatcher.ts#invokeTool` (:832) |
| `lat.md/architecture.md:13,15` | dependency rules, `LAYER_ORDER`, `forbiddenSegmentsFor`, `isForbiddenImport` | `[[scripts/check-architecture.ts]]` | `scripts/check-architecture.ts#LAYER_ORDER` (:19), `#forbiddenSegmentsFor` (:84), `#isForbiddenImport` (:93) |
| `lat.md/testing.md:43` | size gates | `[[scripts/check-file-length.ts]]`, `[[scripts/check-function-length.ts]]` | the scripts' `MAX_LINES` / `MAX_FUNCTION_LINES` constants |
| `lat.md/testing.md:45` | secret scan | `[[scripts/check-security.ts]]` | `scripts/check-security.ts#auditSecurity` (:43) |
| `lat.md/testing.md:27` | golden-update trailer | `[[scripts/check-golden-updates.ts]]` | `scripts/check-golden-updates.ts#validateGoldenUpdate` (:18) |
| `lat.md/navigation.md:55` | storage facade | `[[persistence]]` prose + `[[src/farmbench/persistence/run-store.ts#openRunStore]]` | already narrow — no change needed |

## Rule applied

Keep a whole-file link only when the prose discusses the module as a whole (barrels, directories, generated artifacts). Replace it with `src/path.ts#symbol` when the sentence names a symbol that exists in current source. All replacement targets above were confirmed to exist by the AST symbol scan; no invented symbol was used. The 7 "symbol absent" hits from an initial exploratory name list were probe guesses not cited by any prompt and are excluded.

## Not changed

Barrel/directory links in `lat.md/api-barrels.md` (`src/farmbench/index.ts`, `public/**`) are intentionally whole-file because the section is about export surfaces, not individual functions. `lat.md/lat.md`'s topic index links to `[[navigation]]`, `[[architecture]]`, etc. — cross-doc links, not source links — and stay as-is.
