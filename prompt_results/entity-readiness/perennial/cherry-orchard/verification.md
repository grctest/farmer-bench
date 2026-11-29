# Verification — Cherry orchard (`cherry`)

Persona (analytical): seed 1001, ruleset `standard`, canonical `buildStartingState` opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/` (HEAD `b170effb`, 2026-11-28 mtimes); **committed-artifact** = dated `lat.md/`/`CHANGELOG.md`/prior-pack claim; **runtime-probed = none** (no dispatcher probe, `bun test`, check chain or live model).

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| cherry profile + catalog exclusion | `perennial-blocks.ts#PERENNIAL_PROFILES:85-100`; `catalog/schemas.ts#CROP_IDS` | source-verified | PASS (cherry absent from CROP_IDS) |
| paid care and guards | `perennial-blocks.ts#establishBlock:216`, `#pruneBlock:297`, `#thinFruit:338`, `#applyBlockWork:384` | source-verified | PASS |
| factor reaches harvest + bounded score | `perennial-blocks.ts#perennialBlockFactor:713`, `#harvestBlock:489`, `#recordBlockYield:453` | source-verified | PASS (CH-F1/F4 fixed) |
| sale / lien / NAV / removal | `perennial-blocks.ts:555-710`; `lender.ts#lienSaleGuard`; `scoring.ts:276-298,757` | source-verified | PASS with CH-02/CH-06 warnings |
| tool exposure single + aliases | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:137-590` (crop_id at `:203`) | source-verified | PASS |
| observation wiring | `perennial-blocks.ts#perennialBlockView:754-790`; `observe-views.ts:2666` | source-verified | PASS |
| stale age-based doc | `lat.md/plan-prompts.md` vs `tools/registry/perennial-blocks.ts:442` | committed-artifact | OPEN doc gap CH-05 |
| dispatcher / profitability | not run | not re-probed | Not verifiable |

## Evidence classes

- **source-verified** — direct read of the named current `src/farmbench` file; derived arithmetic labelled as such, never a runtime claim.
- **committed-artifact** — dated design/prior-pack statement; corroborates intent or records a fix, not today's dispatcher behaviour.
- **runtime-probed** — none; no dispatcher, test suite, check chain or model provider was run.

## Key re-verification results

- CH-01 reproduced by arithmetic (`:92,476-477`); disclosed at `:495,556-572`.
- CH-02 (`:590` vs `:598`), CH-03 (`:485-488` vs `tools/registry/perennial-blocks.ts:359-371`), CH-04 (`:856` vs `:871`), CH-06 (`scoring.ts:276-298` vs `:668`) all reproduce.
- Resolved: score clamp (`:453`), `crop_id` alias (`tools/registry/perennial-blocks.ts:203`), owner-hour disclosure (`:89-107`), tool description (`:442`).

## Non-claims

No PASS is an observed runtime outcome. No profitability figure, harvest success, lot id or cash posting is claimed from a probe.
