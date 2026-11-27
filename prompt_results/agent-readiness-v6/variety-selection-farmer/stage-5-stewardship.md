# Stage 5: Stewardship — variety-selection-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`order_input` refuge checks and `plant_field` contract/seed-SKU/seed-lot gates into `refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit`, `seedSkuGateMet`; `file_specialty_document`, `record_isolation` and `relicense_seed` where their schemas apply.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_specialty_document` and `record_isolation` in `specialtyMarketToolEntries`; `relicense_seed` in `inputsToolEntries` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | `record_isolation` and `file_specialty_document` have required-alternative groups in `REQUIRED_TOOL_ARGS`; field/lot/contract aliases are exposed | source-verified |
| Dispatcher validation | Closed alternatives for document/contract/distance and field/lot; night mutation refusal | source-verified |
| Handler | Specialty handlers call `stewardshipAudit(savedTraitSeed)`, `cleanoutHoursRequired` and identity gates; planting calls `postStewardshipFine` and `seedSkuGateMet` | source-verified |
| Engine mutation | `refugeOrderGate` uses `refugeComplianceMet` on caller-attested acres; `postStewardshipFine` posts a licence fine on saved trait seed; `relicenseSeedLot` mints a compliant lot | source-verified |
| Scheduler / Night caller | No scheduler path re-checks refuge at stand completion | source-verified |
| Persisted state / invariants | Seed-lot `traitLicensed`, programme gate results and fines persist in lots/ledger | source-verified |
| Observation / alert | `SEED_REFUGE_SHORTFALL` and enabling tool are published at order time; no planted-refuge observation exists | source-verified |
| Ledger / NAV / scoring | Fines and remedy fees post through `postLedgerEntry`; no refuge-derived settlement factor consumes planted acres | source-verified |

## Positive path

A signed programme with an approved SKU and compliant refuge acres orders trait seed, plants with a clean tender, and passes the IP identity gates at specialty settlement.

## Negative / guard path

`LICENSE_REQUIRED` blocks saved trait seed and names `relicense_seed`; unapproved SKUs return `UNKNOWN_PRODUCT`; short refuge returns `REFUGE_SHORTFALL` at ordering. However, an attested refuge that is never actually planted is not detected later (H-56-3), and `cleanoutHoursRequired` is computed from records at specialty settlement rather than verified from a logged field operation at planting.

## Exact source citations

- src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet#REFUGE_REQUIRED_PCT#cleanoutHoursRequired#stewardshipAudit#seedSkuGateMet#cleanoutEvidenceStatus
- src/farmbench/engine/input-market.ts#refugeOrderGate#seedOrderRefugeCheck#relicenseSeedLot#REFUGE_ENABLING_TOOL
- src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries#file_specialty_document#record_isolation
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/engine/specialty-contracts.ts#postStewardshipFine

## Evidence labels

**source-verified** for all traced rows; **historical** for prior leads. No **runtime-probed** claim.

## Stage-specific findings

- **H-56-3 (High)** — refuge compliance is attested, not verified against planted refuge.
