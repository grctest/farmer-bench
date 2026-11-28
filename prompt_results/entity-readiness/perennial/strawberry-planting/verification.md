# Verification - Strawberry planting (`strawberry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| strawberry profile + provisional constant | src/farmbench/engine/perennial-blocks.ts:106-136; catalog/source-register.ts:1349 | source-verified | PASS |
| in-year bearing gate | src/farmbench/engine/perennial-blocks.ts#harvestBlock:476-477 | source-verified | PASS |
| provisional tag reaches sale | src/farmbench/engine/perennial-blocks.ts:514-527 / :637-642 | source-verified | PASS |
| provisional settlement haircut | src/farmbench/engine/perennial-blocks.ts:493-512 | source-verified | OPEN (ST-01) |
| tool exposure is single | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries:117 | source-verified | PASS |
| recent yieldScore validation | src/farmbench/tools/registry/perennial-blocks.ts:387-398 | source-verified | PASS - resolved |
| stale age-based doc | lat.md/plan-prompts.md:43 vs PR:422 | committed-artifact | OPEN doc gap (ST-05) |
| dispatcher / profitability | not run | not re-probed | Not verifiable |

## Evidence classes used

- **source-verified** - direct read of the current `src/farmbench` file named in the row; arithmetic derived from it is labelled as such and never used to claim runtime success.
- **committed-artifact** - a dated `lat.md/`, `CHANGELOG.md` or prior-pack statement. It corroborates intent or records a fix; it does not prove today's dispatcher behaviour.
- **not re-probed** - runtime status for every dispatcher, `bun test`, check-chain and live provider claim.

## Execution limits and non-claims

No public-dispatcher probe was authorized; no test suite, check chain or model provider was run. Every PASS is a source-wiring or arithmetic result. No profitability figure, harvest success, lot id or cash posting is claimed as an observed runtime outcome. Findings marked resolved were re-derived from current source and are not counted as open gaps.
