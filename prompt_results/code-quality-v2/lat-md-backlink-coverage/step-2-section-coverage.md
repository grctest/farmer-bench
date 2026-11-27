# Step 2 — Section coverage for undocumented symbols

For each symbol with no adjacent `@lat:` backlink, the correct action is to add the backlink to the section that already describes its behavior; a new section is only warranted where none fits. This audit proposes links only — no `lat.md/` or source file was edited.

## Existing sections that already own the behavior (source-verified)

| Undocumented symbol | Existing section to host the backlink | Evidence that the section already describes it |
|---|---|---|
| `engine/facade.ts#snapshot` | `design-decisions#Immutable state` | `lat.md/design-decisions.md:31-33` describes the identity cache and `stateHash`; `snapshot` is the caller that composes both. |
| `engine/tick.ts#assertSameSystemSet` | `design-decisions#Comparability contracts` | `lat.md/design-decisions.md:23-25` names it explicitly and states the name-only comparison. |
| `runner/dispatcher.ts#invokeToolCore` | `tools#Dispatcher sessions` / `simulation#Phase clock` | `lat.md/cli-and-operations.md:37` and prior prose describe the phase-boundary choke point; `invokeToolCore` at :915 holds the guards. |
| `runner/dispatcher.ts#isSuccessfulEnvelope`, `#isFailedEnvelope` | `tools#Tool registry` or `error-model#Tool result codes` | Both are envelope type guards at :353/:360 feeding the result-code taxonomy. |
| `engine/scoring.ts#terminalLiquidationBeatsHolding` | `design-decisions#Gameability resistance` | `lat.md/design-decisions.md:63-65` names it as the anti-arbitrage proof. |
| `season/orchestration.ts#orchestrateSeason` | `scoring#Season orchestration` | `lat.md/architecture.md:7` and `navigation.md:35-39` describe the exact ordering / bounded-parallelism contract at :177. |
| `validity/gates.ts#evaluateValidityGates` | `validity#Publication gates` | `lat.md/design-decisions.md:55-57` names it and the fail-closed evidence model. |
| `tools/tool-codes.ts#canonicalToolCode` | `error-model#Tool result codes` | `lat.md/error-model.md:21` names it as the alias normalizer. |
| `engine/systems.ts#createStandardSystems`, `#catalogSystemOptions` | `design-decisions#Comparability contracts` | `lat.md/design-decisions.md:25` calls `createStandardSystems` the only assembler. |
| `catalog/loader.ts#loadCatalogBundle` | `catalog#Catalog bundle` | `lat.md/navigation.md:65-67` describes path/mtime/size fingerprinting. |
| `providers/session.ts#runProviderDay` | `providers#Session loop` | `lat.md/navigation.md:55-57` names the morning-to-night loop. |

## New sections

**None warranted.** Every symbol above is already covered by a section that names the symbol in prose; the defect is the missing source-side backlink, not a missing concept. Creating new sections would add prose volume without improving navigation, which the prompt explicitly discourages.

## Caveat

The contiguous-comment scan is conservative: an `@lat:` more than one blank line above a declaration is treated as belonging to the previous declaration (as with `navSnapshot`/`snapshot` and `AttemptManifest`/`orchestrateSeason`). Before applying any fix, confirm the intended owner by reading the adjacent comment block; the file/symbol locations above are current as of this audit. Proposed exact comments are in [findings-and-fixes.md](findings-and-fixes.md).
