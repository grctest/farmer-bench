# Stage 3: Refuge — seed-supply-refuge-farmer

## Stage verdict

Not functional for the advertised refuge gate (source-verified).

## Scope

Order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate, persisted evidence, required share, shortfall codes and recovery.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Requirement source | `refugeRequirementForSeedProduct` scans signed specialty contracts and `SPECIALTY_PROGRAMME_TERMS` for documents matching `/refuge/i` | source-verified |
| Catalogue terms | Every `SPECIALTY_PROGRAMME_TERMS.documents` list uses ids such as `approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`; no list contains `refuge` | source-verified |
| Result | `refugeRequirementForSeedProduct` always returns `undefined`, so `seedOrderRefugeCheck` returns `{ checked: false }` for every seed order | source-verified |
| Attestation handling | Caller `refugeAcres`/`totalAcres` are echoed in `ignoredArgs`; only persisted identity on lots/scheduled items/fields is read by `persistedRefugeAcres` | source-verified |
| Shortfall codes | `REFUGE_REQUIRED`, `REFUGE_SHORTFALL`, `SEED_REFUGE_SHORTFALL` notice and `REFUGE_ENABLING_TOOL` are implemented | source-verified |
| Compliance math | `refugeComplianceMet` uses `REFUGE_REQUIRED_PCT` from `specialty-contracts` | source-verified |
| Settlement gate | `specialtyIdentityGates` considers `refuge_record` and persisted acres, but only on identities that exist | source-verified |
| Planting-side gate | No refuge reference exists in `registry-work-order-planting.ts` or activation; the shortfall notice claims a block that is not implemented | source-verified |
| Ledger / NAV | No refuge-specific posting | source-verified |

## Positive path (unreachable as written)

If a programme published a refuge document, a signed contract would require persisted refuge acres and a short order would be refused with a specific enabling tool.

## Negative / guard path

**M-64-2:** no programme publishes such a document, so the whole gate is inert. **M-64-3:** even a shortfall notice claims a planting-side block that no registration enforces. An honest agent cannot satisfy or even discover the requirement.

## Exact source citations

- src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct#programmeRequiresRefuge#seedOrderRefugeCheck#persistedRefugeAcres#REFUGE_ENABLING_TOOL
- src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS#REFUGE_REQUIRED_PCT#refugeComplianceMet#specialtyIdentityGates
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder

## Evidence labels

**source-verified** for all rows; prior SS-03/SS-05 leads **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **M-64-2 (Medium):** unreachable refuge requirement.
- **M-64-3 (Medium):** advertised planting-side block is absent.
