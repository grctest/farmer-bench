# Stage 2 — Ruleset parsing

`parseRulesetId` and the run-config validator both fail closed on unknown rulesets, and `standard` resolves exactly as documented; the parser is live via the CLI, while a second validator inside `resolveRunConfig` guards library callers.

## Live callers and behaviour

- `parseRulesetId` (`src/farmbench/engine/run-config.ts:68-73`) throws `RangeError('--ruleset must be one of standard, realism_v1.')` for anything outside `VALID_RULESETS` (`:60`). Its only production caller is `src/farmbench/cli/commands/run.ts:174-177`, reached from `runRunCommand` → `RUN_SPECS` `--ruleset` flag (`:56-61`). The CLI's `enumFlag` rejects bad values before the parser, so at the CLI boundary the parser is defence-in-depth; the direct `--seed 1` parser probe confirmed the `RangeError` still fires when called directly.
- `resolveRunConfig` (`:200-261`) independently checks the same set at `:204-207` and throws `unknown ruleset: …` — that is the live guard for `createRun` and library callers (`src/farmbench/engine/facade.ts:105-131`, `src/farmbench/public/engine-core.ts:125`).
- Adjacent parsers are live at the same CLI site: `parseSpatialCellM` (`:76-82`) and `parseLivestockDetail` (`:85-92`). Probes: `cellM=7` → `--cellM must be one of 1, 5, 10.`; `detail=bogus` → `--livestock-detail must be one of herd, cohort, individual.`; valid values return `10` and `'herd'`.
- No dead/duplicate parser was found: `parseRulesetId`, `parseSpatialCellM`, `parseLivestockDetail` each have exactly one production caller chain (CLI → driver → `createRun`), and `resolveRunConfig` has a separate engine/public chain. This part of the lens passes.

## `--seed 1` results

- `bun run farmbench run --seed 1 --ruleset bogus` → exit 2, `--ruleset must be either "standard" or "realism_v1".`
- `parseRulesetId('standard')` → `'standard'`; `parseRulesetId('realism_v1')` → `'realism_v1'`; `parseRulesetId('bogus')` → throws as above.
- Resolved config for implicit vs explicit standard: `{rulesetId:'standard', spatial:{cellM:10,zonesEnabled:false,gridEnabled:false}, livestock:{detail:'herd'}}` in both; `JSON.stringify(cfgImplicit) === JSON.stringify(cfgExplicit)` was `true`.

## What works / what is broken

- Works: rejection, vocabulary and resolution are correct and observable through the public CLI and parser surface.
- Broken for this persona: the two validators use different error strings (`--ruleset must be one of…` vs `unknown ruleset: …`), and the parser's `RangeError` is unreachable via the CLI because `enumFlag` runs first. Low impact — recorded for completeness, not as a blocker.
- The consequential defect is *after* parsing: `createRun` treats the identical resolved config differently depending on whether a flag was stated (Stage 4).
