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

## Enhancement pass

Re-verified every finding against current source. Runtime not re-probed (no dispatcher probe authorized); setup unchanged (seed 42, `realism_v1`, standard diversified farm, 365 days).

- Re-verified: `seedSkuGateMet` fail-open (`specialty-contracts.ts:638-648`); settlement-only isolation gate (`specialty-contracts.ts:1228-1237` fed by `record_isolation`, `markets-specialty.ts:704-758`); `relicense_seed` fixed fine and repeat charge (`inputs.ts:540-598`); SKU normalization and bushel settlement (`specialty-contracts.ts:361-380,597-613`); stale prompt owners (all symbols now in `specialty-contracts.ts`); fine callers (`registry-work-order-planting.ts:1068-1080`, `registry-work-order-activation.ts:640-675`, `markets-specialty.ts:843-854`).
- Corrected: SP-01 scope - `postLicenceFine` (`markets-specialty.ts:190-208`) is a third non-idempotent fine path using the `losses` account, not `fines`.
- New: NEW-01 - `relicense_seed` never clears `specialtyIdentity.stewardshipAuditPassed`, which a refused settlement stamps `false` (`markets-specialty.ts:845-848`) and the gate keeps reading (`:832-835`), so the paid recovery path cannot unblock the lot (`inputs.ts:578-598`, `input-market.ts:528-530`).
- Fix assessment: SP-04's fix needs improvement - the engine has no persisted field-to-field distance (only water/well/house setbacks at `water-rights.ts:1736-1744` and neighbour distance/bearing at `crop-interventions.ts:376-392`), so "read neighbouring trait-field distances" requires a new geometry datum.
- Could not be verified: SP-02's identity (no current doc/source names it; the prompt asserts it reproduces), a second seed year, and all runtime/profitability questions.
- Queries/reads: `grep isolationDistanceM|isolationRequiredM|isolationMet|isolationComplianceMet|isolationDistanceMet`, `grep stewardshipAuditPassed|stewardshipFinePosted|licensingReceipt`, `grep relicenseSeedLot`, `grep postLicenceFine`, `grep inputsToolEntries`, `grep distanceTo|neighbour geometry`; read `engine/specialty-contracts.ts` (290-489, 560-739, 1150-1239), `tools/registry/markets-specialty.ts` (185-234, 280-359, 690-889), `tools/registry/inputs.ts` (500-619), `tools/registry-work-order-activation.ts` (600-729), `tools/registry-work-order-planting.ts` (1020-1129), `engine/input-market.ts` (515-544, 840-909).
- Evidence classes: all enhancement claims source-verified; none committed-artifact, runtime-probed or historical.
