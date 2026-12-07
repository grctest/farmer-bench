# Verification — seed-production farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (current single ruleset)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What verified

- `isApprovedSeedSku` (`src/farmbench/engine/specialty-contracts.ts:597`) and `seedSkuGateMet` (line 638) exist and are called at planting creation and activation (`registry-work-order-planting.ts:1223`, `2020`; `registry-work-order-activation.ts:678`).
- `IP_ISOLATION_REQUIRED_M` (50), `REFUGE_REQUIRED_PCT` (0.2), `SAVED_TRAIT_SEED_FINE_CENTS` (50,000) and `plantingBlocked` exist in `specialty-contracts.ts` (lines 306, 413, 383, 386).
- `postStewardshipFine` posts `fines`/`cash` and is called from two paths (`specialty-contracts.ts:650-677`; `registry-work-order-planting.ts:1069`; `registry-work-order-activation.ts:664`).
- `relicense_seed` is a registered action in `inputsToolEntries` (`src/farmbench/tools/registry/inputs.ts:516-601`).
- Isolation distance is compared at specialty sampling (`markets-specialty.ts:737-747`), and refuge compliance at `input-market.ts:382`, `1305`.

## What did not verify

- SP-02's identity could not be re-derived from current docs or source; it is treated as historical.
- No 365-day seed-42 run was executed, so no runtime success or profitability is claimed.
- A second seed year was not probed.

## Search queries used

- `export (function|const) (isApprovedSeedSku|seedSkuGateMet|IP_ISOLATION_REQUIRED_M|REFUGE_REQUIRED_PCT|SAVED_TRAIT_SEED_FINE_CENTS|inputsToolEntries|plantingBlocked|postStewardshipFine|REPLANT_SEED_UNITS)` over `src/farmbench`
- `seedSkuGateMet|postStewardshipFine|plantingBlocked|stewardshipAudit|isApprovedSeedSku|refugeComplianceMet` over `src/farmbench`
- `isolationComplianceMet|isolationCompliant|IP_ISOLATION_REQUIRED_M|refugeComplianceMet` over `src/farmbench`
- `relicenseSeedLot|seedLotPlantingEligibility` over `src/farmbench`
- `SP-02|SP-01|SP-03` over `lat.md` → no matches

## Evidence summary

| Claim | Class |
|---|---|
| SKU gate exists and is called | source-verified |
| SKU gate fails open | source-verified |
| Saved-seed fine is non-idempotent | source-verified |
| Isolation checked only at delivery | source-verified |
| Relicensing is a fixed fine | source-verified |
| Seed SKU has no distinct lot identity | source-verified |
| SP-02 | historical/unverified |
| Profitability | not established |

## Results

Verdict: **Partially functional** (technical), **not established** (economic). Findings: 0 Critical, 0 High, 5 Medium, 1 Low.
