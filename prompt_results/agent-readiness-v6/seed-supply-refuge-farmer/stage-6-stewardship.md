# Stage 6 - Stewardship

Trace `savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine, and stewardship audit settlement.

Verdict: **Not functional** - the recovery path is dead and the fine repeats (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `savedSeed`/`traitLicensed`/`germTested` are `order_input` options (`src/farmbench/tools/registry/inputs.ts:210-270`); `relicense_seed` is registered (`inputs.ts:514-600`). | source-verified |
| Named seed lots | `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` (`input-market.ts:534-591`) validates germination 0-100, vigor/purity 0-1, storage enum, harvest year and boolean trait licence; saved seed defaults to 75% germination, 0.8 vigor, ambient shed, unlicensed. | source-verified |
| Planting refusal | `src/farmbench/tools/registry-work-order-planting.ts:1105-1122`: an unlicensed trait lot calls `postStewardshipFine` then returns `LICENSE_REQUIRED` with `enablingTool: 'relicense_seed'`. `src/farmbench/engine/varieties.ts#seedLotPlantingEligibility` (`varieties.ts:337-360`) repeats the gate for activation. | source-verified |
| Fine | `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (`specialty-contracts.ts:635-660`) posts 50,000 c from `fines` to cash. It has no idempotency stamp, so every retry of the refused plant charges another 50,000 c. | source-verified |
| `relicense_seed` prerequisite | The handler requires `programsState.applications` to include `seed_receipt:<seedLotId>` (`inputs.ts:539-551`). No writer of that key exists anywhere in `src/` (grep finds only this read and the `licensingReceipt` copy the tool itself writes at `:588`), so the only registered relicensing tool always returns `LICENCE_REQUIRED` with `enablingTool: 'order_input'`. | source-verified |
| Settlement audit | `specialtyIdentityGates` requires `stewardshipAuditPassed === true` for programmes with `requiresStewardshipAudit` (`specialty-contracts.ts:1235-1260`); ordered dealer seed stamps true, saved seed stamps false (`input-market.ts:865-877`). | source-verified |
| Schema | `relicense_seed` has no raw surface entry, so its exported schema falls back to `action` + common keys and does not declare `seedLotId`, although the handler requires it (`inputs.ts:522-532`); the permissive domain validation schema is what admits it. | source-verified |

## Trace

- `order_input { savedSeed: true, traitLicensed: false }` -> lot with `traitLicensed: false`.
- `plant_field` -> fine 50,000 c + `LICENSE_REQUIRED`; retry -> another 50,000 c.
- `relicense_seed { seedLotId }` -> `LICENCE_REQUIRED` (`seed_receipt:<lot>` missing), forever.
- The advertised recovery (`enablingTool: 'relicense_seed'`, whose own `enablingTool` is `order_input`) forms a loop with no producer of the receipt.

## Defect

- **S-01 (High)**: dead relicensing path plus a repeatable fine.
- **S-06 (Low)**: `relicense_seed`'s required `seedLotId` is absent from its exported schema.
