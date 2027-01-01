# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`.
Evidence classes: `source-verified` + `runtime-probed` (seed `1`).

Ranked by severity.

---

## F-01 (High) — Bloom-spray breach records but does not dock the fee at normal settlement

**Where:** `src/farmbench/engine/bees.ts` settlement block, the `bloomSpray`
derivation next to `contractBloomSpray` (currently around lines 1880–1900).

**Observed:** with `WO-SPRAY-1` applied at day 72 inside window 67–85:
- settlement on a `flowering` stand → `feeFactor 0.75`, `settlementCents 544275`;
- settlement on a `grain_fill` stand (the normal 70% GDD `endDay`) →
  `feeFactor 1`, `settlementCents 725700` (full fee) with `bloomSpray:true` and
  `beekeeperFeeDockShare:0`.

**Cause:** `contractBloomSpray` correctly reports the breach, but the code then
recomputes `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)`.
The settlement day is the contract's 70% GDD boundary, where the stand is
usually `grain_fill`, so `floweringFieldIds` is empty and `beekeeperFallout`
receives `bloomSpray:false` and returns `feeDockShare:0`. The breach is stored
but never priced. The delivery note also prints `bloom spray off
(WO-SPRAY-1)`.

**Fix (exact):** in `src/farmbench/engine/bees.ts`, feed the persisted breach
evidence to `beekeeperFallout` instead of the settlement-day flowering flag:

```ts
const bloomSprayBreach =
  sprayEvidence.bloomSpray && targetFieldId !== undefined;
const fallout = beekeeperFallout({
  hivesAdjacent: true,
  bloomSpray: bloomSprayBreach,
  coordinated,
});
```

Keep `floweringFieldIds` only for the delivery narrative if desired; drop the
`bloomSpray` gate on the fee dock. Also gate the `sprayOrderId` suffix in
`deliveryBasis` on the same value used for the narrative (`bloomSpray`), so a
spray that was not priced does not read as "off (WO-…)".

**Regression test:** extend
`tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts`
— settle a `contractState` whose stand is `grain_fill` with a `spray_field`
`workOrder` applied inside the window and assert
`bloomSpray === true`, `beekeeperFeeDockShare === 0.25`,
`feeFactor === 0.75` and `settlementCents < cleanSettlementCents`.

---

## F-02 (High) — Harvested honey cannot be sold (`TRACEABILITY_INCOMPLETE`)

**Where:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
(honey lot construction, around lines 346–370); gated at
`src/farmbench/tools/livestock/registry-livestock-sales.ts:853`.

**Observed:** `manage_bees action=harvest` returns `OK` and mints lot
`HNY-0-150-evening-2`; the next `sell_product` for `honey_extracted` returns
`TRACEABILITY_INCOMPLETE` (lotIds `['HNY-0-150-evening-2']`).

**Cause:** `honey_extracted` is in
`src/farmbench/engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS`, so
`traceabilityComplete(lot)` must pass; the harvested honey lot carries no
`seedLotId`/`origin`/`harvestReport`. The sale gate therefore blocks every
fresh honey lot, so the "bottle honey from a humid store" arm of this audit can
never reach cash at any grade.

**Fix (exact):** stamp a lineage marker on the lot in `harvestApiaryHoney`
(same object passed to `withHoneyOversupplyOnLot`), e.g.:

```ts
seedLotId: `apiary:${harvestedEntries.map((e) => e.colony.id).join(',')}:${state.clock.yearIndex}`,
```

`traceabilityComplete` accepts a non-empty `seedLotId`
(`src/farmbench/engine/food-safety.ts:463`). Do not relax the gate; preserve
lineage so the residue/withdrawal checks still have a trace.

**Regression test:** add a unit that runs `harvestApiaryHoney` then
`sellLivestockProduct` for `honey_extracted` and asserts `code === 'OK'` and a
non-zero `revenueCents`.

---

## F-03 (Medium) — Honey grade readout ignores persisted storage downgrade

**Where:** `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`
(around lines 1429–1461) and
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade`
(line 1412).

**Observed:** after a humid night tick writes `entry.honeyGrade:'processing'`,
`apiaryObservationProjection` reports `grade:'A'` and
`honeyGrade.priceMultiplier:1` with `settledGrade:'processing'`, and
`manage_bees action=grade` reports `A`.

**Cause:** both readers use `honeyGradeFromHiveState` only (moisture, purity,
residue, smoke, health) and never call `apiaryStorageQuality` with the stored
temperature/humidity/days, even though settlement and harvest grade from
storage.

**Fix (exact):** in both projection sites, take the worse of the hive-state
grade and the storage grade, or read the persisted `entry.honeyGrade` when
present. Minimum change in `apiaryObservationProjection`:

```ts
const storageGrade = apiaryStorageQuality({
  moisturePct: entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct,
  floralPurityPct: entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct,
  smokeTaintPct: entry.smokeTaintPct ?? 0,
  tempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
  humidityPct: entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
  days: entry.storageDays ?? 0,
});
const grade = gradeMultiplier(storageGrade.grade) < gradeMultiplier(honey.grade)
  ? storageGrade.grade : honey.grade;
```

Mirror the same worst-grade fold in `manageBeesGrade` so both readouts agree
with settlement.

**Regression test:** after the humid tick, assert
`apiaryObservationProjection(entry, source).grade === 'processing'` and
`manageBeesGrade(...).grades[0].grade === 'processing'`.

---

## F-04 (Low) — `manage_bees` description advertises a non-existent `contracts` action

**Where:** `src/farmbench/tools/livestock/apiary.ts` tool description
(line ~51) vs `invokeApiaryTool`.

**Observed:** `invokeTool(session, 'manage_bees', { action: 'contracts' })`
returns `VALIDATION_ERROR { action: 'contracts' }`; the dispatcher only handles
the bare actions `offers`, `accept_contract`, `cancel_contract`,
`inspect_contracts`.

**Fix (exact):** either route `action === 'contracts'` to `manageApiaryContracts`
with a nested verb, or rewrite the description to say `actions offers, accept_contract,
cancel_contract, inspect_contracts`. The description-only change is sufficient.

---

## F-05 (Observation, no change recommended) — Paid booking-fee path is unreachable for new contracts

**Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
(`accept_contract` requires a bound `state.fields` field) and
`src/farmbench/engine/bees.ts:1957` (`internalService → nightPayableCents = 0`).

**Observed:** every freshly accepted offer is `direction:'internal'`
(`feeDepositCents:0`, no cash deposit), so the 25% booking share only exists as
`settlementCents` on internal contracts and as real cash on legacy/foreign-field
rent-out contracts. This matches the published model in
`lat.md/livestock.md#Pollination booking-fee fallback` ("the farm is the
beekeeper"), so no code change is requested; note it for agents writing
expectations about fee cash flows.

---

## Notes

- Every `src/...ts#symbol` and `lat.md/...` reference cited by the prompt
  resolves in the current tree.
- The audit's expected outcomes were verified as *possible*: the breach record
  exists, the booking share math is exact, `pollinationFactor` responds only to
  live colonies, storage downgrades are persisted, and the settlement invariant
  recomputes the payable. F-01 and F-02 are the gaps where the expected
  consequence does not reach the payable/realized outcome.

---

# Implementation status (2026-12-30)

All findings are closed; no blocked items remain. F-01 and F-02 fixes were
already present in the working tree when this implementation pass ran; they
were verified end-to-end and covered with regressions. F-03 and F-04 were
implemented in this pass.

## F-01 (High) — Implemented and verified

- **Status:** Implemented.
- **Files/symbols:** `src/farmbench/engine/bees.ts` (`createApiarySystem`
  settlement derivation: `sprayEvidence`, `bloomSprayBreach`, `bloomSpray`,
  `sprayOrderId`); `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`
  (`appliedYearIndex`/`appliedDay`).
- **Behavior:** `beekeeperFallout` now receives the persisted in-window
  insecticide breach (`bloomSpray = bloomSprayBreach`) instead of re-testing
  settlement-day flowering.
- **Regression test:** `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts`
  → `F-01 a bloom spray on a grain_fill stand still docks the delivery fee`.
- **Evidence (seed `1`, window 67–85, `WO-SPRAY-1` applied day 72):**
  - `flowering`: clean `725700` → sprayed `544275` (`feeFactor 0.75`,
    `beekeeperFeeDockShare 0.25`)
  - `grain_fill`: clean `725700` → sprayed `544275` (identical dock)
  - `bloomSpray: true`, `sprayOrderId: 'WO-SPRAY-1'`, deliveryBasis reads
    `bloom spray on (WO-SPRAY-1)`.
- **Intentional behavior change:** a persisted in-window spray now prices the
  settlement fee even when the stand is past flowering on settlement night.

## F-02 (High) — Implemented and verified

- **Status:** Implemented.
- **Files/symbols:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  stamps `origin.apiaryId`; `src/farmbench/engine/food-safety.ts#traceabilityComplete`
  accepts `originApiaryId`.
- **Regression test:** `tests/unit/runner/apiary-tools.test.ts` →
  `harvests extracted honey in Evening and sells it at catalog price`
  (sale `OK`, `revenueCents: 1500`).
- **Evidence:** harvest `OK` mints `HNY-0-1-evening-3` with
  `origin: { apiaryId: 'B-001', day: 1, yearIndex: 0 }`; `sell_product` returns
  `OK` at 500 c/lb.

## F-03 (Medium) — Implemented and verified

- **Status:** Implemented.
- **Files/symbols changed:**
  - `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` —
    computes `apiaryStorageQuality` and folds the worse stored grade into
    `grade`, `honeyGrade.grade`, `honeyGrade.priceMultiplier`,
    `honeyGrade.issues` and `honeyGrade.crystallized`.
  - `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade`
    — publishes `grade`, `priceMultiplier` and merged `issues` from the
    effective (hive + storage) grade.
- **Regression tests:** `tests/unit/engine/honey-storage-environmental.test.ts`
  → extended `grade read surfaces publish the storage-merged effectiveHoneyGrade`;
  added `humid storage downgrade reaches the observation projection and grade readout`.
- **Evidence:** after a humid night tick, persisted `honeyGrade: 'processing'`;
  projection returns `grade: 'processing'`, `honeyGrade.grade: 'processing'`,
  `honeyGrade.priceMultiplier: 0.4`; `manage_bees action=grade` returns
  `grade: 'processing'`, `effectiveHoneyGrade: 'processing'`.
- **Intentional behavior change:** the primary `grade` readout now matches
  settlement/sale grading.

## F-04 (Low) — Implemented and verified

- **Status:** Implemented (description-only, as the report allowed).
- **Files/symbols changed:** `src/farmbench/tools/livestock/apiary.ts`
  `manage_bees` description now lists bare actions `offers, accept_contract,
  cancel_contract, inspect_contracts` (removed the nonexistent `contracts`
  wrapper).
- **Regression test:** `tests/unit/runner/apiary-contract-tools.test.ts` →
  `manage_bees advertises only contract actions the dispatcher accepts`
  (asserts description and dispatches `offers`).
- **Affected stale reference artifact (not regenerated):**
  `docs/reference/tools/apiary.json` still holds the old description; running
  `bun run docs:tools` would refresh it. No runtime behavior impact.

## F-05 (Observation) — No change

- Published internal-only booking-fee model. Arithmetic re-verified:
  `round(7257 × 1 × 0.25) = 1814` for a zero-delivery contract.

## Additional in-scope fix

- `tests/unit/animal-fixes-high.test.ts`: added the required
  `effectData.productId` to the spray work-order fixtures. Without it the
  `isInsecticideProduct` filter added to `contractBloomSpray` threw a
  `TypeError` on an unlabeled test work order.
