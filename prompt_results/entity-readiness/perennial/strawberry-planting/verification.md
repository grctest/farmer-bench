# Verification — Strawberry planting (`strawberry`)

Persona (analytical): seed 1001, ruleset `standard`, canonical `buildStartingState` opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/` (HEAD `b170effb`, 2026-11-28 mtimes); **committed-artifact** = dated `lat.md/`/`CHANGELOG.md`/prior-pack claim; **runtime-probed = none**.

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| strawberry profile + provisional constant | `perennial-blocks.ts:106-136`; `catalog/source-register.ts:1346,1529` | source-verified | PASS |
| in-year bearing gate | `perennial-blocks.ts#harvestBlock:476-477` | source-verified | PASS |
| provisional tag reaches sale | `perennial-blocks.ts:514-527`, `:637-642` | source-verified | PASS |
| provisional settlement haircut | `perennial-blocks.ts:493-512` | source-verified | OPEN — ST-01 |
| tool exposure + aliases/disclosure | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:137-590` (`:203`, `:89-107`) | source-verified | PASS |
| recent yieldScore validation | `tools/registry/perennial-blocks.ts:407-418`; engine `:453` | source-verified | PASS — resolved |
| stale age-based doc | `lat.md/plan-prompts.md` vs `tools/registry/perennial-blocks.ts:442` | committed-artifact | OPEN doc gap — ST-05 |
| dispatcher / profitability | not run | not re-probed | Not verifiable |

## Evidence classes

- **source-verified** — direct read of the named current `src/farmbench` file; derived arithmetic labelled, never a runtime claim.
- **committed-artifact** — dated design/prior-pack statement; corroborates intent or records a fix, not today's dispatcher behaviour.
- **runtime-probed** — none; no dispatcher, test suite, check chain or model provider was run.

## Key re-verification results

- ST-01 reproduced: full provisional band settles with no discount (`:493-512`, `:637-642`).
- ST-02 (`:590` vs `:598`), ST-03 (`:485-488` vs `tools/registry/perennial-blocks.ts:359-371`), ST-04 (`:856` vs `:871`) all reproduce.
- Resolved: score clamp (`:453`), `crop_id` alias (`:203`), owner-hour disclosure (`:89-107`), tool description (`:442`).
- Register constantId verified at `catalog/source-register.ts:1346,1529`.

## Non-claims

No PASS is an observed runtime outcome. No profitability figure, harvest success, lot id or cash posting is claimed from a probe.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 4 resolved finding group(s), 2 still open (ST-01, CH-06 family).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
