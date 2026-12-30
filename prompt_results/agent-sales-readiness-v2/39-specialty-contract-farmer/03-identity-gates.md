# Identity gates — do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## Answer

**Yes — the gates are live on the settlement path and reject non-conforming lots with `IDENTITY_GATES_FAILED` and zero settlement.**

- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1208`) is called by `sample_lot` (`markets-specialty.ts:682`) and by `settle_specialty_contract` (`markets-specialty.ts:1252`).
- `cleanoutComplete` (`specialty-contracts.ts`) is called inside `specialtyIdentityGates` through `cleanoutComplete(record.cleanoutHoursLogged, record.cleanoutHoursRequired)`; its evidence is derived by `deriveIdentityRecord` from actually-cleaned hygiene machines and bin-prep records, not from caller text.

## How each gate is derived (state-based)

| Gate | Derived from | Live source |
|---|---|---|
| `approvedSku` | seed chain's seed lot product/approved SKU (and `seedSkuGateMet`) | `deriveIdentityRecord` → `seedChainForLot` |
| `isolation` | field/lot `specialtyIdentity.isolationDistanceM` vs `IP_ISOLATION_REQUIRED_M` (50 m) — **but see F-03, this value comes from `record_isolation` caller input** | `deriveIdentityRecord` |
| `cleanout` | `hygiene.machines` last cleanout in the current year + `structures.lastBinPrepYearIndex` | `deriveIdentityRecord` → `cleanoutHoursRequired` / `cleanoutHoursLoggedFromRecords` → `cleanoutComplete` |
| `offType` | `offTypePctFromSeedPurity(seedLot.purity)` ≤ `OFF_TYPE_TOLERANCE_PCT` (0.02) | `deriveIdentityRecord` |
| `refuge` | programme requires `refuge_record` or refuge acres present → `refugeComplianceMet` | `specialtyIdentityGates` |
| `audit` | `stewardshipAuditPassed` (saved trait seed blocks) | `deriveIdentityRecord` → `stewardshipAudit` |

## Probe (seed 1)

- Bad lot: seed `seed-soybean`, no machine cleanout.
  - `sample_lot` → `approvedSku: false`, `cleanout: false` (`cleanoutEvidence: "no_evidence"`), `allMet: false`, `failed: ["approvedSku","cleanout"]`.
  - `settle_specialty_contract` → `IDENTITY_GATES_FAILED`, `failed: ["approvedSku","cleanout"]`, `settlementCents: 0`, `enablingTool: "sample_lot"`.
- Good lot: seed `seed-corn`, machine cleaned this year, 50 m isolation, purity 0.99 → all gates true; settlement OK.
- 100 bu at 460c + 50c premium × 100 = 51,000c cash.

## Findings

### G-1 (High) — Gate failure names the wrong enabling tool

`IDENTITY_GATES_FAILED` returns `enablingTool: "sample_lot"` unconditionally (`markets-specialty.ts:1318-1327`). `sample_lot` only re-derives and persists the same state-derived gates; it cannot repair an approved-SKU, cleanout, isolation or audit failure. An agent that follows the hint loops.

- Real remediation: `order_input` (approved seed), `manage_sprayer clean` / `manage_storage prep_bin` (cleanout), `record_isolation` (isolation), or re-plant (off-type/audit).
- Fix: return a per-gate `enablingTool` map (e.g. `{ approvedSku: 'order_input', cleanout: 'manage_sprayer clean', isolation: 'record_isolation' }`) or at minimum omit the false hint.

### G-2 (High) — `cleanoutComplete` is live, but only if a machine is actually registered/cleaned and a bin is prepped

The gate is genuine but silent about how to satisfy it when no hygiene seam or machine record exists: `hygieneFor` returns `undefined`, `cleanedEquipmentCount = 0`, and the gate reports `cleanoutEvidence: "no_evidence"` with no enabling tool. This matches "fail closed" but makes the loop hard to discover.

- Fix: when `cleanout` fails and `hygiene` has no matching machines or the structure has no prep stamp, name `manage_sprayer register` / `manage_sprayer clean` / `manage_storage prep_bin` in the failure payload.

### G-3 (Medium) — Isolation gate is caller-assertable via `record_isolation`

`record_isolation` (`markets-specialty.ts:737`) writes the caller's `distanceM` straight into `field.specialtyIdentity.isolationDistanceM` / `lot.specialtyIdentity.isolationDistanceM` with no check that the field exists, that the neighbour is real, or that any measurement occurred. A caller can submit `distanceM: 999` and satisfy a 50 m gate.

- Probe: `record_isolation { fieldId: 'F-001', distanceM: 999 }` → `OK`, persists `isolationDistanceM: 999`, `isolationMet: true`.
- Probe: `record_isolation { fieldId: 'F-NOPE', distanceM: 999 }` → still `OK`, `isolationMet: true` (state unchanged).
- Fix: derive isolation from field geometry/neighbour state (or a measured survey record) and reject unknown field/lot ids; at minimum echo that the value is an operator attestation and not evidence.

### G-4 (Medium) — `allowedCropIds` is only checked on the flower branch

`settle_specialty_contract` calls `specialtyProgrammeAcceptsCrop` only inside `if (isFloristProgramme(programmeId) || isFlowerLot(lot))` (`markets-specialty.ts:1188-1215`). Programmes with non-flower `allowedCropIds` (e.g. `food_grade_dry_bean: ['dry_bean']`, `fresh_pumpkin: ['pumpkin']`) never enforce their crop scope.

- Fix: hoist the crop-scope check out of the flower condition and run it for every programmeId.
