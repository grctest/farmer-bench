# Stage 3 — Identity gates

Do `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and `refugeComplianceMet`
all fail closed, and can a real crop lot reach a conforming state?

## What works

`specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts`, line 1208) builds an
AND gate over `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge` and `audit`, and
`settle_specialty_contract` calls it before any money moves.

Each predicate fails closed on a missing input:

- `cleanoutComplete(hoursLogged, hoursRequired)` delegates to
  `cleanoutEvidenceStatus` — `0/0` logs are `'no_evidence'`, never `met` (lines 272-300).
- `isolationDistanceMet(distanceM, requiredM)` requires both values to be defined and finite
  (lines 302-312); a missing distance fails the gate.
- `offTypeToleranceMet(pct)` requires `record.offTypePct !== undefined` before the predicate
  is even called (gate expression line 1239).
- `refugeComplianceMet(refugeAc, totalAc)` requires both numbers to be present
  (lines 425-441, gate expression 1261-1268).
- `approvedSku` fails when a programme publishes `approvedSkuIds` and the record has no
  approved SKU or no variety record (lines 1225-1238).
- `audit` fails unless `stewardshipAuditPassed === true` when the programme requires it.

Gates are waived only when the programme's `documents` array does not include the
corresponding document id (`has(documentId)` helper, lines 1215-1216). That is deliberate:
`ethanol_processor` and `fresh_pumpkin` do not require `cleanout_log` or `off_type_sample`,
so their gates pass.

## What is broken or missing

### 1. The seed chain cannot be resolved for a harvested lot → `approvedSku` and `offType` always fail (BLOCKER)

`deriveIdentityRecord` (markets-specialty.ts, line 265) resolves seed identity exclusively
through `seedChainForLot` (line 223):

- `harvestOrder` is found by `L-${order.id} === lot.id`. Harvested lots are actually named
  `L-F-001-Z-01-corn-Y0` (the `L-` prefix is applied to the field-zone-crop-year id), so
  this never matches.
- The fallback `plantOrder` requires `effectData.seedLotId !== undefined` **and** a matching
  `lot.seedLotId` / `lot.seedLot?.lotKey`. Harvested lots carry neither field — the harvest
  completion code never copies seed identity onto the lot
  (`src/farmbench/engine/crop-completion-harvest.ts`, `harvestReport` block, lines 1550-1600).

Seed-1 dispatcher probe `IP_CORN` (planted `seed-corn` with `seedLotId: 'L-PROBE-SEED-CORN'`,
`seedLot: { purity: 0.99, traitLicensed: true }`; `record_isolation` recorded 80 m):

```
sample.gates  = { approvedSku:false, isolation:true, cleanout:false, cleanoutEvidence:"no_evidence",
                  offType:false, refuge:true, audit:true, allMet:false }
sample.failed = ["approvedSku","cleanout","offType"]
sample.identity = { programmeId:"ip_corn", isolationDistanceM:80, ... }   // no approvedSkuId, variety, offTypePct
settle.code  = "IDENTITY_GATES_FAILED"    settlementCents: 0, cashDelta: 0
```

`seedChainForLot` also ignores `lot.fieldId` even though the harvested lot carries it, so
`record_isolation` on the field (rather than the lot) does not reach the gate either.

Consequences: no programme that publishes `approvedSkuIds` or `off_type_sample`
(`ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `food_grade_oats`,
`food_grade_dry_bean`, `ip_sorghum`, `sunflower_oil`, `canola_oil`, `ware_potato`,
`premium_alfalfa`) can ever present a conforming lot. `florist_recurring` fails similarly
because `variety_record` needs a `variety` that only the same dead seed chain supplies.

### 2. The cleanout requirement omits the planting/harvest machines (MEDIUM)

`deriveIdentityRecord` counts machines from `state.workOrders` whose `machineId !== null`
for `plant_crop`/`harvest_crop` orders (lines 273-292). `completeWorkOrder` clears
`machineId` to `null` and only keeps `lastMachineId`
(`src/farmbench/engine/scheduler/work-orders.ts`, line 1573). By the time the crop is
harvested and sampled, both work orders are complete, so the machine set is empty and
`cleanoutHoursRequired` is 0.

Observed in `IP_CORN`:

```
cleanoutHoursLogged: 0, cleanoutHoursRequired: 0, cleanoutEvidence: "no_evidence"
```

Paid `clean_implement` on `planter_8row` (2,500c, OK) and `manage_storage action=prep_bin`
(2,500c, OK) changed nothing: `sample_lot` still reported the same zeros. `clean_implement`
stamps `state.machinery.machines[].lastCleanoutYearIndex`
(`src/farmbench/tools/registry/machinery-logistics.ts`, line 555), while the gate reads
`hygieneFor(state).machines` (`src/farmbench/engine/sprayer-hygiene.ts`, line 143), and
`registerSprayer` refuses any machine whose `equipmentId` does not contain `sprayer`
(sprayer-hygiene.ts line 245). A planter/combine can never enter the hygiene seam the gate reads.

The gate is still *passable* by the wrong route: storing the lot into a prepared bin
(`store_grain` + `prep_bin`) sets `cleanoutHoursLogged = 1` and `cleanoutHoursRequired = 1`
(one bin, zero machines), so `cleanoutComplete(1, 1)` returns true. Confirmed with a fixture
lot (`/tmp` probe `bin-cleanout.ts`):

```
sample.gates = { approvedSku:false, isolation:false, cleanout:true,
                 cleanoutEvidence:"met", offType:false, ... }
```

So the published "2 hours per machine plus 1 per bin" (`cleanoutHoursRequired`) is not
enforced, and the documented paid implement cleanout is priced but not read.

### 3. `specialtyIdentityGates.allMet` folds a string field into a boolean AND (LOW)

`allMet: Object.values(gates).every(Boolean)` (line 1276) includes `cleanoutEvidence`
(`'met' | 'short' | 'no_evidence'`, a non-empty string). It happens to be masked because the
boolean `cleanout` gate is computed from the same evidence, but the expression is fragile.

## How to fix

- In `seedChainForLot`, fall back to `lot.fieldId` (the harvested lot carries it) when the
  `L-${order.id}` harvest-order lookup misses; on harvest completion copy `seedLotId` and
  seed-lot identity from the crop stand/plant order onto the harvested lot; and record the
  auto-selected `seedLotId` in the `plant_crop` effectData even when the caller did not name it.
- Read `order.lastMachineId` (not `order.machineId`) when counting plant/harvest machinery,
  and count `state.machinery.machines[].lastCleanoutYearIndex` for those machines as cleanout
  hours — or make `clean_implement` stamp the hygiene seam for non-sprayer machines.
- Build `allMet` from the boolean gates only.
