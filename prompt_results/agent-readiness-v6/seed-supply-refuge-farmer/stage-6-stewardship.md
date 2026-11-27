# Stage 6 — Stewardship

## Stage verdict: Partially functional

Saved seed, trait licence flags, germination testing, stewardship audit, planting refusal/fine and `relicense_seed` are live; refuge share is not verified at planting.

## Scope

Trace `savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine and stewardship audit settlement.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input` seed-lot args, `relicense_seed` inputs (inputs.ts:33, 389); planting tools | source-verified |
| Provider schema/fallback/aliases | `savedSeed`/`saved_seed`/`farmSaved`, `traitLicensed`/`trait_licensed`, `germTested`/`germ_tested`, `germinationPct`, `vigor`, `purity`, `storageCondition` admitted | source-verified |
| Dispatcher validation | seed-lot args rejected on non-seed products (inputs.ts:240-248) | source-verified |
| Handler | `seedLotArgs` built and passed to `placeInputOrder`; saved defaults `traitLicensed:false` (input-market.ts:465, 700-705) | source-verified |
| Engine | `stewardshipAudit(savedTraitSeed)` blocks with `LICENSE_REQUIRED` and a fine (specialty-contracts.ts:358-367); `postStewardshipFine` posts `fines`/`cash` (specialty-contracts.ts:550-575) | source-verified |
| Planting caller | `registry-work-order-planting.ts:562-563` and `registry-work-order-activation.ts:340-341` call `postStewardshipFine` when `lot.seedLot.traitLicensed === false` | source-verified |
| Night caller | speciality settlement reads `stewardshipAuditPassed` (specialty-contracts.ts:794-811) | source-verified |
| Persisted state/invariants | `seedLot` identity on lots, trait flag typed by `assertInvariants` | source-verified |
| Observation | `get_input_market` publishes `refugeTerms` and shortage alerts | source-verified |
| Ledger/NAV/scoring | fine debits `fines`, credits cash; failed IP lots fall back to `failedLotPriceCents` | source-verified |

## Positive path

Saved trait seed is flagged `traitLicensed:false`; planting is fined and refused until `relicense_seed` marks it licensed; a certified lot with a germination test settles a premium lot.

## Negative/guard path

A clean dealer lot passes the audit; a missing refuge document does not block seed at planting (stage 3 finding SS-05).

## Findings

- **SS-05 (Medium):** no planting-side refuge verification. Fix: in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, call `refugeComplianceMet` against the field's persisted `specialtyIdentity.refugeAcres` and return `REFUGE_SHORTFALL` with `enablingTool:'order_input'` when below `REFUGE_REQUIRED_PCT`.

Source label: source-verified throughout. No runtime probe was run.
