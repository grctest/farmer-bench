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
