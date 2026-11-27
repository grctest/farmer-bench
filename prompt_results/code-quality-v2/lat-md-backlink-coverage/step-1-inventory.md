# Step 1 — Inventory of exports and backlinks

An AST-backed scan of all 616 non-artifact `.ts` files under `src/farmbench/` (TypeScript 6.0.3, `ts.createSourceFile`) counted exported declarations and looked for an `@lat:` in the comment block contiguous with each declaration.

## Measured inventory (source-verified)

| Metric | Count |
|---|---|
| `.ts` files under `src/farmbench/` | 616 |
| Exported declarations (functions, classes, consts, types, interfaces, enums) | 7,730 |
| With an `@lat:` in the immediately preceding comment block | 1,106 |
| Without an adjacent `@lat:` | 6,624 |
| `// @lat:` comments in `src/farmbench/` | 740 |
| Files carrying at least one `@lat:` | 616 |

The raw export count is dominated by catalog schema objects, Zod/TypeBox declarations and config bags that are not architectural anchors; "no backlink" is therefore **not** by itself a defect. `CONTRIBUTING.md:36-42` requires near-100% *descriptive comment* coverage, not a backlink on every export. The contract that matters for this prompt is `lat.md/lat.md:5` — "Source modules carry `// @lat:` comments that link a concrete section … describing their behavior" — applied to symbols the prose actually names.

## Prompt-named anchors (source-verified, current source)

Checked with an AST declaration lookup plus a contiguous-comment scan; `OK + @lat` means an adjacent backlink exists:

| Anchor | Current location | Adjacent `@lat:` |
|---|---|---|
| `facade.ts#createRun` | `engine/facade.ts:96` | yes — `architecture#Module layers`, `#Run lifecycle`, `catalog#Run configuration` (:92-94) |
| `facade.ts#endPhase` | `engine/facade.ts:268` | yes — `navigation#Simulation and state` (:257) |
| `facade.ts#snapshot` | `engine/facade.ts:385` | **no** (the :364 link belongs to `navSnapshot`) |
| `tick.ts#runTick` | `engine/tick.ts:80` | yes — `navigation#Simulation and state` (:71-73) |
| `registry.ts#TOOL_REGISTRY` | `tools/registry.ts:578` | yes — `tools#Tool registry`, `navigation#Tools and agent behavior` (:575-576) |
| `dispatcher.ts#invokeTool` | `runner/dispatcher.ts:832` | yes — `architecture#Module layers`, `navigation` (:829-830) |
| `scoring.ts#scoreFarmRun` | `engine/scoring.ts:968` | yes — `architecture#Run lifecycle`, `design-decisions#Gameability resistance`, `navigation` (:957-960) |
| `orchestration.ts#orchestrateSeason` | `season/orchestration.ts:177` | **no** (:36-37 links attach to `AttemptManifest`) |
| `rng.ts#RNG_STREAMS` | `core/rng.ts:7` | yes |
| `canonical.ts#canonicalHash` | `core/canonical.ts` | yes |

Additional anchor symbols named by `lat.md/` prose but with no adjacent backlink in the current scan: `tick.ts#assertSameSystemSet` (:113), `dispatcher.ts#invokeToolCore` (:915), `dispatcher.ts#isSuccessfulEnvelope` (:353), `#isFailedEnvelope` (:360), `scoring.ts#terminalLiquidationBeatsHolding` (:1402), `validity/gates.ts#evaluateValidityGates` (:188), `tool-codes.ts#canonicalToolCode` (:897), `systems.ts#createStandardSystems` (:165), `catalog/loader.ts#loadCatalogBundle` (:167).

Every anchor symbol above **exists** in current source; no stale/absent anchor was invented. The 40 "no `@lat:`" results in the earlier coarse scan were re-checked with the contiguous-comment rule; the list above is the conservative set. All proposed additions are recorded in [findings-and-fixes.md](findings-and-fixes.md); none was applied.
