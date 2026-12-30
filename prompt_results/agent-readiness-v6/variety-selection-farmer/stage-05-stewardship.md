# 5. Stewardship

**Scope:** trace `order_input` refuge checks and `plant_field` contract/seed-SKU/seed-lot gates into
`refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit` and `seedSkuGateMet`; evaluate
`file_specialty_document`, `record_isolation` and `relicense_seed`; verify actual planted refuge and
cleanout evidence rather than caller attestations.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| `refugeComplianceMet` (20%) live callers | `input-market.ts:382`, `:1307` | source-verified | Pass |
| `REFUGE_REQUIRED_PCT` synced 0.2 | `specialty-contracts.ts:422`; `input-market.ts:1157` literal | source-verified | Pass |
| `cleanoutHoursRequired` = 2h/machine + 1h/bin | `specialty-contracts.ts:255`; called in `markets-specialty.ts:324` | source-verified | Pass |
| `cleanoutHoursLoggedFromRecords` from persisted machine/bin stamps | `markets-specialty.ts` 300–324 | source-verified | Pass (state-derived, not caller boolean) |
| `stewardshipAudit` saved-trait seed | `specialty-contracts.ts:410`; callers `markets-specialty.ts:312,863`, `inputs.ts:541` | source-verified | Pass |
| `seedSkuGateMet` at planting | `registry-work-order-planting.ts:1374`, `2155`; `registry-work-order-activation.ts:748` | source-verified | Pass |
| `file_specialty_document` schema admits contract/document | `REQUIRED_TOOL_ARGS` adds `contractId`/`contract_id`/`document`/`doc`/`documentId`; handler validates against programme documents | runtime-probed (pure boundary read) + source | Pass |
| `record_isolation` schema admits field/lot + distance | `REQUIRED_TOOL_ARGS.record_isolation` adds `distanceM`/`distance`/`fieldId`/`lotId` | runtime-probed (pure boundary read) + source | Pass |
| `relicense_seed` schema admits seed lot + charges fine | generated schema has `seed_lot_id` (and `seedLotId` via alias); handler charges `stewardshipAudit(true).fineCents` | runtime-probed (pure boundary read) + source | Pass |
| Refuge evidence is an actual planted record, not caller numbers | `refugeOrderGate` uses `attested.refugeAcres` when no persisted identity exists; `placeInputOrder` persists it; settlement reads the same identity | source-verified | **Fail** — F-VS-03 |
| Order-side refuge gate hard-refuses shortfall | `order_input` calls `refugeOrderGate` before `placeInputOrder` | source-verified | Pass |
| Saved-trait seed breach blocks planting | `traitLicensed === false` → `LICENSE_REQUIRED`, enabling `relicense_seed` | source-verified | Pass |
| Stewardship fine charged once per breach | `postStewardshipFine` has no once-key; plant, activation and relicense each charge | source-verified | **Fail** — F-VS-04 |
| Order-side refuge readout reflects state gate | `placeInputOrder` calls `seedOrderRefugeCheck` without state/policy | source-verified | **Fail** — F-VS-05 |
| Zoned planting enforces same commission/seed SKU gates | `createZonedPlantingWorkOrder` 2155 | source-verified | Pass |
| Settlement re-derives identity from persisted state | `deriveIdentityRecord` (variety from lot/field/seed chain; caller `variety` ignored) | source-verified | Pass |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `order_input` | 51 / inputs / `M/A/E` | closed; refuge aliases + variety | `registry/inputs.ts` | always (phase) |
| `plant_field` | 11 / field_work / `*` | closed; seed SKU/lot, refuge args | `field-work.ts` → `createPlantingWorkOrder` | always (phase), Night blocked |
| `file_specialty_document` | 31.6 / markets / `M/A/E` | generated: `contractId`/`contract_id`, `document`/`doc`/`documentId` | `markets-specialty.ts:567` | always (phase) |
| `record_isolation` | 31.8 / markets / `M/A/E` | generated: `field_id`/`lot_id`, `distanceM`/`distance`, `neighbouringCrop` | `markets-specialty.ts:705` | always (phase) |
| `relicense_seed` | 51.15 / inputs / `M/A/E` | generated: `seed_lot_id` | `inputs.ts:516` | always (phase) |
| `specialtyMarketToolEntries` | — | — | `markets-specialty.ts` | — |

### Engine + observation

- `order_input` on a seed product: `refugeOrderGate` resolves the active signed contract via
  `refugeRequirementForSeedProduct`, reads persisted refuge from inventory/scheduled/field
  `specialtyIdentity`, and returns `OK` / `REFUGE_REQUIRED` / `REFUGE_SHORTFALL`; a shortfall
  refuses before any ledger write. `placeInputOrder` persists the `specialtyIdentity` (including
  `refugeAcres`/`refugeTotalAcres`/`stewardshipAuditPassed`) on the scheduled delivery.
- `plant_field` checks the seed lot's `traitLicensed` and seed chain via `seedLotPlantingEligibility`
  (`SEED_LICENSE_REQUIRED` / `SEED_CHAIN_REQUIRED`), the signed programme's SKU via
  `seedSkuGateMet`, and a signed refuge programme via `seedOrderRefugeCheck` (strict).
- `settle_specialty_contract` re-derives `variety`, `approvedSkuId`, isolation, cleanout,
  off-type, refuge and `stewardshipAudit` from lots/fields/machines (`deriveIdentityRecord`, 280–370);
  caller booleans are not read.
- `relicense_seed` (`inputs.ts:516`) clears `traitLicensed` on the lot and posts the fine.
- `file_specialty_document` validates the document against `specialtyProgrammeTerms(...).documents`
  and is idempotent; `record_isolation` stores the measured distance on field/lot.

### Persisted state / invariants

- Scheduler/Night caller: none directly for refuge/cleanout/SKU/create (`plant_field` validation runs synchronously at creation/activation); the scheduler's planting activation re-checks `seedSkuGateMet` at `registry-work-order-activation.ts:748`.
- `ExtendedSystems.signedSpecialtyContracts` (documents, programme, status),
  `InventoryLotState.seedLot`/`specialtyIdentity`, `field.specialtyIdentity`, machine
  `lastCleanoutYearIndex`, structure `lastBinPrepYearIndex`.
- `assertStateInvariants` validates inventory lots and the extended systems.

### Observation / alert

- The order/plant rejection paths return specific codes with `enablingTool` (`order_input`,
  `relicense_seed`, `file_specialty_document`).
- `get_input_market` publishes `refugeTerms {requiredRefugePct: 0.2, enablingTool: 'order_input'}`.
- `get_market_offers` publishes `specialtyContractDocs`; `get_specialty_terms` returns the approved
  SKUs, documents and obligations.

### Ledger / NAV

- `relicense_seed` posts `losses`/`cash` 50,000c; `plant_field` on a saved-trait breach also posts
  `fines`/`cash` 50,000c (F-VS-04).
- Specialty settlement pays the programme premium only on conforming persisted evidence; failed lots
  fall back to `failedLotPriceCents`.

## Stage verdict

**Partially functional in source.** The stewardship machinery is live and state-derived for cleanout,
SKU, seed chain and settlement. However, the refuge obligation is satisfied by caller-supplied acre
numbers on `order_input` with no planted-refuge record checked (**F-VS-03**, High), the stewardship
fine is not once-keyed across refusal/relicense (**F-VS-04**, Medium), and the order-side refuge
readout hides the state gate (**F-VS-05**, Medium). No runtime probe was performed.
