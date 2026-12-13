# Stage 7 - Saved seed and relicensing

Saved-seed pricing and relicensing must apply only where genuinely applicable, and a flower hybrid must not bypass identity or expense through them.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Saved-seed pricing exists | Pass | source-verified | `src/farmbench/engine/input-market.ts#SAVED_SEED_PRICE_SHARE = 0.3` (`:303`), applied at `:824-828` |
| Saved seed is minted as an untested lot | Pass | source-verified | `#mintOrderedSeedLot:538+`; certified false, 0.8 establishment until a germination test (`src/farmbench/tools/registry-work-order-planting.ts:1151-1167`) |
| Relicensing is explicit | Pass | source-verified | `#relicenseSeedLot:528-530`; `relicense_seed` tool path; trait seed defaults to unlicensed |
| Licence breach is caught at planting | Pass | source-verified | `registry-work-order-planting.ts:1102-1119` posts a stewardship fine and returns `LICENSE_REQUIRED` with `enablingTool: relicense_seed` |
| Saved seed is restricted to open-pollinated crops | **No** | source-verified | The option is accepted for every `seed`-category product (`src/farmbench/tools/registry/inputs.ts:269-284`, `345-364`); no crop/hybrid check exists and the flower crop rows publish no open-pollinated/hybrid flag |
| Plug orders interact correctly | **No** | source-verified | `isSeedProductId` is false for `plug-*` (`input-market.ts:516-522`), so the order-level seed branch at `:420` and the seed-lot options are inconsistent with the `category === 'seed'` minting at `:867-895` |

## Full trace

- **Public tool:** `order_input` with `savedSeed`/`germTested`/`traitLicensed`; `relicense_seed`.
- **Handler:** `src/farmbench/tools/registry/inputs.ts:269-364`; `input-market.ts:824-828`.
- **Mutation:** order price and seed-lot fields (`input-market.ts:867-895`).
- **Night caller:** none.
- **Observation:** `seedLot` fields in inventory; `LICENSE_REQUIRED` at planting.
- **Ledger effect:** lower prepaid/cash at order; fine at a licence breach (`postStewardshipFine`).
- **Source symbols:** `SAVED_SEED_PRICE_SHARE`, `relicenseSeedLot`, `isSeedProductId`, `seedLotPlantingEligibility`.
- **Evidence class:** source-verified.

## Analysis

The relicensing mechanics are coherent and the licence breach is priced rather than silently allowed. What is missing is a crop-policy filter: any seed SKU can be bought at 30% as "saved", including flower seed whose catalog row does not say whether it is open-pollinated. If these flower SKUs are hybrids, the path is a 70% discount with only an establishment haircut as friction. This is a policy gap, not proof of a hybrid, so it is ranked Medium.

## Stage findings

- **FLW-03 (Medium):** saved seed/relicensing is crop-agnostic with no flower hybrid guard.
