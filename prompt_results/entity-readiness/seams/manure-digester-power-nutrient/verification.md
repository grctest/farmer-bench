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

## Enhancement pass

Re-verified from current source (seed 42 setup unchanged; runtime not
re-probed):

- F1: `digesterNavDeltaCents` `diversified-enterprises.ts:927-933`; decommission
  posting `:1013-1041`; NAV obligations `scoring.ts:1274-1304`; structure basis
  `:1060-1070`.
- F2: `diversified-enterprises.ts:1263-1266`, `:1296-1301`; manure comparison
  `manure-application.ts:500-546`; writer `soil.ts:683-692`.
- F3: handler `diversification.ts:385-420`; engine `:1219-1327`.
- F4: handler `diversification.ts:362-378`; engine net `:1180`.
- F5: `diversification.ts:525`, `:533`, `:539-542`.
- F6: `diversified-enterprises.ts:1148-1176` (revenue posted before costs).

Could not verify: any runtime behaviour (no probe), whether the digestate
nutrient rate is calibrated against the manure path at runtime, and full
`assertDiversifiedState` behaviour. Source-verified facts only.

Queries/reads used: `grep` for
`export function consumeInventoryQuantity`,
`digesterNavDeltaCents`, `marginCallDeadlineDay` (other seam); direct reads of
`diversified-enterprises.ts:250-339,900-1328`,
`tools/registry/diversification.ts:60-129,320-429,500-579`,
`soil.ts:660-719`, `manure-application.ts:500-559`,
`storage-logistics.ts:840-919`, `power-system.ts:560-729`,
`scoring.ts:265-294,595-734,1260-1319`. No bash, no test/harness/lat CLI run.

Evidence-class summary for the enhancement pass: source-verified - all six
re-verifications; committed-artifact - none; runtime-probed - none; historical -
the original prompt's resolved notes (unchanged).
