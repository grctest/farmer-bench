# Verification

## What was verified

- Perennial bearing ages are explicit profile constants (`src/farmbench/engine/perennial-blocks.ts:85-171`), and harvest rejects `NOT_BEARING` (`:864`).
- Strawberry yield/price is tagged provisional (`perennial-blocks.ts:178-185`; `lat.md/crops.md:91`).
- Fish price resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER` but falls back to `FISH_CENTS_PER_LB` (`animal-enterprises.ts:64`, `:86-106`).
- Refuge acres are a persisted attestation with a fail-closed compliance gate (`input-market.ts:1250-1327`; `specialty-contracts.ts:416-430`); no refuge opportunity credit exists in `profit-opportunities.ts`.
- `tool-codes.ts` publishes `NOT_IMPLEMENTED` (`:351`) and `UNSUPPORTED` (`:474`).
- No `fixedCost`/`fixed_cost`/`FIXED_COST` symbol exists under `src/farmbench`.
- `lat.md/v6-remediation.md` and `lat.md/agent-readiness.md` do not exist.

## What was not verified

- Live tool-call responses for each requested seam (no dispatcher probe).
- A full season with a deleted catalog row.
- Whether any UI surface exposes a fixed-cost question.

## rg queries used

- `fixedCost|fixed_cost|FIXED_COST` over `src/farmbench/**/*.ts` -> no matches.
- `fish-cents-per-lb` over `src/farmbench/**/*.ts` and `lat.md/**/*.md`.
- `refugeAcres|refuge` over `src/farmbench/engine/**/*.ts` and `src/farmbench/tools/registry/**/*.ts`.
- `bearingAgeYears|yearsToBearing` over `src/farmbench/engine/perennial-blocks.ts`.
- `NOT_IMPLEMENTED|UNSUPPORTED|UNAVAILABLE|PRODUCT_DECISION` over `src/farmbench/tools/tool-codes.ts`.

## Evidence summary

| Seam | Evidence class | Verdict |
| --- | --- | --- |
| Bearing age | source-verified | Product decision, disclosed provisional |
| Fish price | source-verified | Engine fallback remains (finding) |
| Refuge acres | source-verified | Advisory/compliance only, no credit |
| Fixed cost | source-verified (absence) | No invented constant, no explicit refusal |
| Cited docs | source-verified | Missing (finding) |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No live model provider was invoked.

## Enhancement pass

Re-verified against current source:

- `perennial-blocks.ts`: `PERENNIAL_PROFILES` at `:85` (apple 4, grape 3, peach 3, cherry 5, strawberry 1 bearing years), `FAST_BEARING_PERENNIAL_PROVISIONAL` at `:178-185`, `NOT_BEARING` gate at `:864`, `yearsToBearing` at `:1354`; observation fields at `observe.ts:894,3086`; payback alert at `observe-alerts.ts:1012-1031`.
- `animal-enterprises.ts`: `FISH_CENTS_PER_LB = 500` at `:64`, `fishProvisionalPrice` at `:80`, catalog branch `:89-100`, engine fallback `:101-106`; catalog row `catalog/provisional.ts:829`; source-register row `catalog/source-register.ts:1408`.
- Refuge: `refugeOrderGate` at `input-market.ts:1250-1330` (fail-closed `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`), attested input `:606-609`, persisted identity read `:1223-1236`, registry validation `tools/registry/inputs.ts:291-332`, `refugeComplianceMet` at `specialty-contracts.ts:416-431`.
- `tool-codes.ts`: `NOT_IMPLEMENTED` at `:351`, `UNSUPPORTED` at `:474`.
- No `fixedCost`/`fixed_cost`/`FIXED_COST` symbol under `src/farmbench`.
- `lat.md/*.md` glob: no `v6-remediation.md`, no `agent-readiness.md`.

What was corrected: F-52-1's premise. `lat.md/marketing-channels.md:149-151` documents the engine fallback instead of promising a single authority, so the finding stands only against the probe's no-fallback requirement.

What could not be re-verified: live tool responses for each seam (no dispatcher probe authorized), and the runtime effect of deleting the catalog row.

Queries used: `PERENNIAL_PROFILES|FAST_BEARING_PERENNIAL_PROVISIONAL|NOT_BEARING|yearsToBearing`; `FISH_CENTS_PER_LB|fishProvisionalPrice`; `fish-cents-per-lb`; `fixedCost|fixed_cost|FIXED_COST`; `refugeOrderGate|refugeAcres|refugeTotalAcres`; `refugeComplianceMet|refugeRequirementForSeedProduct`; `NOT_IMPLEMENTED|UNSUPPORTED`; glob `lat.md/*.md`.

Evidence-class summary: every re-checked claim is source-verified with file:line; no runtime-probed or committed-artifact evidence was added. Runtime not re-probed.
