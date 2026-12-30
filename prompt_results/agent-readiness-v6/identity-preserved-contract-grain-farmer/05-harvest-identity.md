# Stage 5 — Harvest and identity

**Verdict: Not functional (source-verified).** Harvest, malting grading and harvest provenance are implemented. Identity evidence is persisted on lot and field, and caller pass labels/hours are ignored. However the cleanout gate can never be satisfied through the public tools (F25-02), and the programme label itself can be supplied by the caller via `sample_lot` without a contract (F25-03).

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. No runtime probe.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Harvest mature trafficable field | `src/farmbench/tools/registry/field-work.ts#harvest_field` (order 17, `*`) → `applyHarvestCompletion` (666) | harvest gates, work order, settlement | Pass |
| Malting grade from N/moisture/germination | `crop-completion-harvest.ts#maltingBarleyHarvestSettlement` (373), `crop-quality.ts#maltingBarleyQuality` (2114) | persisted proteinInputs and seed germination | Pass |
| Lot provenance (variety/programme) | `harvest.ts#harvestToInventory` (828), `crop-completion-harvest.ts` (1492) | stamps `varietyId`, `programmeId`, `specialtyIdentity` | Partial — programme only if field identity already set |
| Isolation evidence | `markets-specialty.ts#record_isolation` (order 31.8) | writes `isolationDistanceM` + `isolationRequiredM: 50` to field/lot | Pass |
| Sample evidence | `markets-specialty.ts#sample_lot` (order 31.7) | derives identity from state; writes lot + field | Pass (with F25-03) |
| Caller labels ignored | `deriveIdentityRecord` | ignores caller `passedSpec`, `offTypePct`, `cleanoutHours*`, `isolationDistanceM` at settlement | Pass |
| Saved-trait seed blocks/fines | `settle_specialty_contract` | `PLANTING_BLOCKED` + 50,000-cent fine | Pass |
| Cleanout gate | `specialtyIdentityGates` (1208) / `deriveIdentityRecord` (289) | hygiene seam only; planter/combine cannot enter it | **Fail (F25-02)** |
| Off-type gate | `offTypePctFromSeedPurity` | derived from seed-lot purity | Pass |
| Refuse gates | `specialtyIdentityGates` | `refuge` waived without attestation | Partial (F25-04) |
| Documents filed | `file_specialty_document` | published ids only | Pass |

## Trace

### `harvest_field` (`*`, order 17)

- **Provider schema:** includes `field_id`, `header_id`, `mismatchOverride`, `frostOverride`, `forecastMinC`, combine settings, `machine_id`, `operator_id`, zone scope.
- **Handler:** `field-work.ts` `harvest_field` → `createHarvestWorkOrder` (harvest gates: maturity, trafficability, window, frost, header coverage) → work order bound to a combine.
- **Completion:** `crop-completion-harvest.ts#applyHarvestCompletion` (666):
  - computes yield/quality, malting protein from `field.proteinInputs`, DON/fusarium, germination;
  - calls `harvestToInventory` with `varietyId` from the latest completed plant order and `programmeId` from `field.specialtyIdentity?.programmeId`;
  - `harvestToInventory` (`harvest.ts` 828) mints lot `L-<order.id>` (consumed quantity, grade, moisture, test weight, `valueCentsPerUnit`, `harvestReport`) and stamps `specialtyIdentity` when a programme/variety exists.
- **Engine mutation:** inventory lot, field history, harvest report, crop-sale revenue is *not* posted at harvest.
- **Ledger/NAV:** no cash; inventory value on NAV.
- **Observation:** field stand cleared; lot visible via `get_inventory`; malting fields carry `harvestReport.proteinPct/germinationPct`.
- **Exact symbols:** `applyHarvestCompletion`, `maltingBarleyHarvestSettlement`, `maltingBarleyQuality`, `harvestToInventory`, `combineLossFromSettings`, `harvestGradeForCrop`.
- **Evidence class:** `source-verified`.

### `record_isolation` (`M/A/E`, order 31.8)

- **Schema:** generated keys include `field_id`, `lot_id`, `distanceM`, `distance`, `neighbouringCrop`, `neighborCrop`.
- **Handler:** requires finite non-negative `distanceM` and at least one of field/lot; writes `{isolationDistanceM, isolationRequiredM: 50, neighbouringCrop?}` into `specialtyIdentity` on the field and/or lot. Returns `isolationMet` and `enablingTool: sample_lot` when met, else `get_specialty_terms`.
- **Mutation:** field/lot `specialtyIdentity`. **Ledger/NAV:** none.
- **Evidence class:** `source-verified`.

### `sample_lot` (`M/A/E`, order 31.7)

- **Schema:** generated keys include `lot_id`, `contract_id`, `programmeId`, `contractKind`, `action` (the handler's explicit extra is `contractKind`).
- **Handler:**
  - requires `lotId`, finds the lot;
  - resolves `programmeId` as `contract?.programmeId ?? knownProgramme(input.programmeId ?? input.contractKind ?? null)` — **a caller can supply the programme with no contract**;
  - calls `deriveIdentityRecord(state, lot, programmeId)` (below);
  - persists the derived record on the lot and, when the seed chain has a field, on the field;
  - returns `{identity, gates, failed}`.
- **Derived record (`deriveIdentityRecord`, line 260):**
  - `seedChainForLot` finds the harvest order (`L-<id>`) and the field's `plant_crop` order; reads `seedLot` from inventory;
  - `approvedSkuId` from the seed lot's persisted identity/productId;
  - `isolationDistanceM` from field or lot identity (recorded only via `record_isolation`);
  - cleanout from hygiene-seam machines whose id matches plant/harvest machine ids (never true for grain — F25-02);
  - `offTypePct = 1 - seedLot.purity`;
  - `refugeAcres/TotalAcres` from the seed lot's identity (caller attestation);
  - `stewardshipAuditPassed: !stewardshipAudit(savedTraitSeed).blocked`;
  - `variety` from persisted field/lot variety or seed productId;
  - fabricates `sampleId: SAMPLE-<year>-<day>-<lotId>` and sample date. There is no separate sample record type; it is a derived stamp.
- **Mutation:** `lot.specialtyIdentity`, `field.specialtyIdentity`.
- **Ledger/NAV:** none (free).
- **Observation recovery:** settlement failure names `enablingTool: sample_lot`; but for grain the failing `cleanout` gate cannot be changed by re-sampling.
- **Critical implication (F25-03):** because `sample_lot` accepts a caller `programmeId` without a contract, and `settle_specialty_contract` accepts a lot identity without a contract, any programme whose document list omits `cleanout_log`, `off_type_sample`, `isolation_record`, `approved_seed_sku` and audit requirements is trivially satisfiable. `ethanol_processor` (documents `delivery_slot`, `moisture_record`, `test_weight_record`; empty approved SKU list; no stewardship audit) yields `gates.allMet === true` on any lot and a 25 cent/bu premium at settlement — with no contract, no documents, and no measurement. `fresh_pumpkin` (1 c/lb) and `florist_recurring` (18/bunch, with the persisting grade gate) are similarly reachable once the programme is stamped via `sample_lot`.
- **Evidence class:** `source-verified`.

### `file_specialty_document` for cleanout/off-type/malting rows

- Filing a `cleanout_log`, `off_type_sample` or `malting_spec` row only appends an id to `contract.documents` and satisfies the `MISSING_DOCUMENT` gate. It does **not** set `cleanoutHoursLogged`, `offTypePct` or `proteinPct`; those are derived from state. This separation is correct, but combined with F25-02 it means a fully filed `cleanout_log` cannot satisfy the identity gate.

### Identity gates (`specialtyIdentityGates`, line 1208)

- **AND gate shape:** `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge`, `audit`, `varietyMet` (folded into `approvedSku`), `allMet`.
- **Per-gate rule:**
  - approved SKU: waived when `approvedSkuIds` empty; otherwise `seedSkuGateMet`; `corn_early` on `ip_corn` blocked unless off-type sample passes;
  - isolation: waived unless `isolation_record` listed;
  - cleanout: waived unless `cleanout_log` listed; otherwise `cleanoutEvidenceStatus(logged, required) === 'met'`;
  - off-type: waived unless `off_type_sample` listed;
  - refuge: required if `refuge_record` listed or refuge acres present on the record (so an attestation voluntarily activates it);
  - audit: required when `requiresStewardshipAudit`;
  - variety: required when `variety_record` listed.
- **Callers:** `sample_lot`, `settle_specialty_contract`, and the Night limit-fill gate (`market-system.ts` line 1764, blocking limit fills for a lot whose programme identity fails).
- **Evidence class:** `source-verified`.

## Findings identified in this stage

- F25-02 (Critical): cleanout gate unsatisfiable.
- F25-03 (Critical): programme identity + premium without a signed contract.

