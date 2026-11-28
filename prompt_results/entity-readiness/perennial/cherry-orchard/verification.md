# Verification - Cherry orchard (`cherry`)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| cherry profile + catalog exclusion | src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:85-100; catalog/schemas.ts#CROP_IDS:43 | source-verified | PASS |
| paid care and guards | src/farmbench/engine/perennial-blocks.ts#establishBlock:216 / #pruneBlock:297 / #thinFruit:338 / #applyBlockWork:384 | source-verified | PASS |
| factor reaches harvest | src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor:713 / #harvestBlock:489 | source-verified | PASS |
| sale / lien / NAV / removal | src/farmbench/engine/perennial-blocks.ts:555-710; lender.ts:661; scoring.ts:276-298,757 | source-verified | PASS |
| tool exposure is single | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries:117; tools/registry.ts:578 | source-verified | PASS |
| observation wiring | observability.ts:513-522; observe-alerts.ts:2082-2097; observe-views.ts:2925 | source-verified | PASS |
| stale age-based doc | lat.md/plan-prompts.md:43 vs PR:422 | committed-artifact | OPEN doc gap (CH-05) |
| dispatcher / profitability | not run | not re-probed | Not verifiable |

## Evidence classes used

- **source-verified** - direct read of the current `src/farmbench` file named in the row; arithmetic derived from it is labelled as such and never used to claim runtime success.
- **committed-artifact** - a dated `lat.md/`, `CHANGELOG.md` or prior-pack statement. It corroborates intent or records a fix; it does not prove today's dispatcher behaviour.
- **not re-probed** - runtime status for every dispatcher, `bun test`, check-chain and live provider claim.

## Execution limits and non-claims

No public-dispatcher probe was authorized; no test suite, check chain or model provider was run. Every PASS is a source-wiring or arithmetic result. No profitability figure, harvest success, lot id or cash posting is claimed as an observed runtime outcome. Findings marked resolved were re-derived from current source and are not counted as open gaps.
