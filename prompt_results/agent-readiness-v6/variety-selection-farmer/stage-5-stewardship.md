# Stage 5 - Stewardship

Goal: trace `order_input` refuge checks and `plant_field` contract/seed-SKU/seed-lot gates into `refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit` and `seedSkuGateMet`; use `file_specialty_document`, `record_isolation` and `relicense_seed` only where their schemas apply; verify actual planted refuge and cleanout evidence rather than accepting caller attestations.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Refuge share rule | `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT` 0.2, `#refugeComplianceMet` (`:410-428`) | source-verified |
| Refuge requirement trigger | `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` (`:1164-1203`): only a signed specialty contract whose programme requires refuge and whose SKU list covers the product | source-verified |
| Refuge evidence source | `#persistedRefugeAcres` (`:1206-1243`) takes the max attested value from inventory lots, scheduled orders and fields; those values originate from `order_input` caller arguments (`:868-873`, `:933-939`) - F-VS-02 | source-verified |
| Order-side gate | `refugeOrderGate` (`input-market.ts:1250-1335`): uses persisted identity when present, else the caller attestation; returns `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with `enablingTool: order_input` | source-verified |
| Planting-side gate | `src/farmbench/tools/registry-work-order-planting.ts:1556-1594` calls `seedOrderRefugeCheck` (strict policy or signed requirement) and refuses on shortfall/required | source-verified |
| Sale-side gate | `src/farmbench/tools/registry/markets-specialty.ts:307-360` reads `chain.seedLot?.specialtyIdentity` and the field acres for the identity sample | source-verified |
| Cleanout hours | `specialty-contracts.ts#cleanoutHoursRequired` (`:243-256`) = 2 h/machine + 1 h/bin; logged from machine/bin records (`markets-specialty.ts:313-320`, `#cleanoutHoursLoggedFromRecords`) | source-verified |
| Cleanout status | `#cleanoutEvidenceStatus` (`:267-...`): `met`/`short`/`no_evidence`; a 0/0 log is never `met` | source-verified |
| Stewardship audit | `#stewardshipAudit(savedTraitSeed)` (`:398-411`): licence breach blocked with a fine; `#postStewardshipFine` posts fines/cash | source-verified |
| Seed SKU gate | `#seedSkuGateMet(programmeId, skuId)` (`:619-635`): fails closed for an unknown programme, checks `approvedSkuIds` against the product id before `::` | source-verified |
| Isolation | `record_isolation` persists `specialtyIdentity.isolationDistanceM`; `IP_ISOLATION_REQUIRED_M` 50 is compared at sale (`markets-specialty.ts:296-329`) | source-verified |
| Relicense | `relicense_seed` (`inputs.ts:513-530`) clears a saved-seed licence breach at a posted fine | source-verified |
| Document filing | `file_specialty_document` records contract documents consumed by `programmeRequiresRefuge`/settlement | source-verified |

## Trace

Signed specialty contract -> `refugeRequirementForSeedProduct` -> `order_input` refuge gate reading attested/persisted refuge -> seed lot `specialtyIdentity` -> planting refuge check -> harvested lot -> sale identity sample: SKU gate, isolation distance, cleanout evidence from records, stewardship audit, off-type from seed purity, refuge share. Cleanout and SKU are evidence-derived; refuge is the one leg that re-reads the earlier caller attestation rather than planted acres.

## Verdict

Partially functional (source-verified). The stewardship chain is wired, but refuge compliance is not measured from planted refuge.
