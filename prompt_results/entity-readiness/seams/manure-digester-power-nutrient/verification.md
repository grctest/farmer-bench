# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no dispatcher probe; no model provider; no test run).

## What was verified (source-verified)

- Tool registration, schemas and handlers for `build_digester`,
  `settle_biogas_revenue`, `apply_digestate`, `sell_power_export`,
  `settle_power_export` in `src/farmbench/tools/registry/diversification.ts`.
- Engine chain in `src/farmbench/engine/diversified-enterprises.ts`
  (`buildDigester:969`, `settleBiogasRevenue:1094`, `applyDigestate:1219`,
  `digesterNavDeltaCents:927`, `byproductSaleGate:304`).
- Shared nutrient writer `src/farmbench/engine/soil.ts:683-692`.
- Lien guard `src/farmbench/engine/lender.ts:815-825` and its export-tool caller
  `diversification.ts:83-96`.
- NAV fold `src/farmbench/engine/scoring.ts` (`structureNavBasisCents:277`,
  inventory `:565-573`, structures `:584-590`, obligations `:1274-1304`).
- Metered export idempotency `src/farmbench/engine/power-system.ts:575-719`.
- Manure N/P/K comparison `src/farmbench/engine/manure-application.ts:530-536`.

## What could not be verified

- The claim that *every* owned sale outlet enforces `byproductSaleGate`: only
  `market-system.ts:1414`, `market-channels.ts:422` and
  `markets-specialty.ts:912` were inspected. Other outlets were not exhaustively
  enumerated.
- Any runtime behaviour: whether a 365-day run reaches terminal state, whether
  Night cadence actually regrades, whether the phase clock allows the sequence
  in practice. Source-derived arithmetic can prove the NAV mismatch but cannot
  prove a dispatcher path succeeds.
- Full invariant behaviour of `assertDiversifiedState` (taken from
  `lat.md/invariants.md:21`, not executed).

## Commands / queries used

`rg` was unavailable in this environment; equivalent searches used the provided
grep tool and `grep -rn`:

```text
buildDigester|settleBiogasRevenue|applyDigestate|digesterNavDeltaCents|DIGESTATE_HANDLING_COST_CENTS_PER_KG|DIGESTER_MIN_HEAD
byproductSaleGate
DIGESTATE_PRODUCT_ID|'digestate'
lienSaleGuard
computeNav / collectRawSums / structureNavBasisCents
applyNutrients
settlePowerExportTool / powerExportLienBlock
grep -o '"<tool>":\[[^]]*\]' src/farmbench/tools/input-schema-fallbacks.json
```

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all six findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the CLN-01/SM-03 caveat was re-checked; SM-03-class NAV mismatch still present (F1) |

## lat.md

No `lat.md/` change was made (the audit only produces reports). `lat check` was
not run because the brief forbids running the lat CLI and it is not installed in
this environment.
