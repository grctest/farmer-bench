# Findings and fixes — identity-preserved settlement farmer

Severity-ranked. Evidence classes: `source-verified` (file/symbol and live-caller chain) and
`runtime-probed` (seed-1 fixed-seed dispatcher probes under `run/`).

---

## BLOCKER

### F1 — The seed chain is unreachable for a harvested lot, so `approvedSku`, `offType` and `variety` gates always fail

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#seedChainForLot` (line 223),
  `#deriveIdentityRecord` (line 265);
  `src/farmbench/engine/crop-completion-harvest.ts` (harvest lot construction, ~line 1550);
  `src/farmbench/tools/registry-work-order-planting.ts` (`plant_crop` effectData, lines 1455-1481).
- **Caller chain:** `settle_specialty_contract` → `deriveIdentityRecord` → `seedChainForLot` →
  `specialtyIdentityGates` → `IDENTITY_GATES_FAILED`.
- **Why:** `seedChainForLot` matches `harvestOrder` by `L-${order.id} === lot.id`, but harvested
  lots are named `L-F-001-Z-01-corn-Y0`. It then needs `plantOrder.effectData.seedLotId` to match
  `lot.seedLotId` / `lot.seedLot?.lotKey` — neither is ever set on the harvested lot, and an
  auto-selected seed lot is not recorded in the plant effect. It also ignores `lot.fieldId`,
  which the lot does carry.
- **Probe (`IP_CORN`, seed 1):** planted `seed-corn` with `seedLotId` and `seedLot.purity=0.99`,
  recorded 80 m isolation, filed all four ip_corn documents. `sample_lot` still reported
  `approvedSku:false, offType:false` with no `approvedSkuId`/`variety`/`offTypePct`, and
  `settle_specialty_contract` returned `IDENTITY_GATES_FAILED` (`settlementCents: 0`, `cashDelta: 0`).
- **Fix:** (a) in `seedChainForLot`, fall back to `lot.fieldId` when the `L-${order.id}` lookup
  misses; (b) copy the seed-lot identity from the crop stand/plant order onto the harvested lot
  in `crop-completion-harvest.ts`; (c) persist the auto-selected `seedLotId` into the
  `plant_crop` effectData; (d) add a regression test: plant seed-corn → harvest → `sample_lot`
  reports `approvedSku:true` and an off-type inside tolerance.

---

## HIGH

### F2 — The IP premium is paid with no signed contract, and the delivery window is skipped

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (contract lookup lines 1054-1065; settlement lines 1512-1555).
- **Caller chain:** `settle_specialty_contract` with no `contractId` → `programmeId` from
  lot/field identity or `contractKind` → `specialtyIdentityGates` → `identityPreservedSettlementCents`
  → `postSpecialtySettlement`.
- **Probe (`NOCONTRACT`, seed 1):** sample a harvested corn lot with
  `contractKind: 'ethanol_processor'`, settle with no `contractId` →
  `code: OK, cashDelta: 41100, contracts: null`. The missing-document and delivery-window
  guards only execute inside `if (contractId.length > 0)`.
- **Why it matters:** the programme traps (`specialty-contracts.ts` lines 820, 975, 1085) say an
  unsigned contract never pays the premium; the persona explicitly signs one. The contract
  record is therefore decorative for the premium path.
- **Fix:** require a signed, document-complete contract when `usesPersistedGates` is true
  (return `SPECIALTY_PROGRAMME_REQUIRED` with `enablingTool: 'sign_specialty_contract'`), and
  run the delivery-day check regardless of whether `contractId` was supplied.

### F3 — `buildObservation` never publishes specialty identity, gate state or sample status

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (lines 2463-2481); `src/farmbench/engine/observe.ts#buildObservation`.
- **Caller chain:** `get_observation` → `buildObservation` → `buildSalesObservationSlices`.
- **Why:** the filter tests `(lot as { programmeId?: string }).programmeId` and
  `lot.grade === 'malting'`, but `sample_lot` writes `lot.specialtyIdentity.programmeId`. The
  `identityPreserved` array is therefore always empty, and because the `credentials` slice is
  only attached when one of its inputs is non-empty, the whole credentials block is absent.
- **Probe (`OBSERVE` / `IP_CORN`, seed 1):** after `sample_lot` persisted a full
  `lot.specialtyIdentity`, `get_observation` returned `credentialsPresent:false,
  identityPreserved:null`. No field reports gates, `sampleId`, `cleanoutEvidence` or the
  premium. The delivery deadline only appears within 60 days and carries `amountCents:null`.
- **Fix:** filter on `lot.specialtyIdentity?.programmeId ?? lot.programmeId`; add per-lot
  `gates` (via `specialtyIdentityGates`), `sampleId`, `premiumCentsPerBu` and the failing
  gate's `enablingTool`; attach the credentials slice unconditionally when a specialty
  contract exists; surface signed contracts outside the 60-day horizon.
- **Related:** the profit levers `specialty_sale` and `sell_specialty_ip`
  (`src/farmbench/engine/profit-opportunities.ts` lines 521 and 673) read the same
  non-existent top-level `lot.programmeId` and a non-existent
  `extendedSystems.specialtyContracts` seam, so they never appear after signing or
  sampling (probe `probes/probe-specialty-loop.ts`: only `direct_sale`/`contract_sale`).

### F4 — Cleanout evidence ignores plant/harvest machines and the paid implement cleanout

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
  (lines 273-330); `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`
  (line 1573); `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`
  (line 555); `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` (line 245).
- **Why:** `machineIds` is built from `order.machineId !== null` on plant/harvest work orders,
  but `completeWorkOrder` nulls `machineId` and keeps `lastMachineId`. Even if it kept the id,
  `registerSprayer` only accepts `equipmentId` containing `sprayer`, and `clean_implement`
  writes `state.machinery.machines` while the gate reads `hygieneFor(state).machines`.
- **Probe (`IP_CORN`, seed 1):** paid `clean_implement` on `planter_8row` (OK, 2,500c),
  `manage_storage prep_bin` (OK, 2,500c) and sprayer registration — `sample_lot` still reported
  `cleanoutHoursLogged: 0, cleanoutHoursRequired: 0, cleanoutEvidence: 'no_evidence'`.
  Separately, storing the lot into a prepared bin (`store_grain` + `prep_bin`) produced
  `cleanout:true, cleanoutEvidence:'met'` with zero machines required — so the published
  "2 h/machine + 1 h/bin" requirement degenerates to a bin-only stamp.
- **Fix:** count `order.lastMachineId` (and read `state.machinery.machines[].lastCleanoutYearIndex`)
  or make `clean_implement` stamp the hygiene seam for non-sprayer machines; compute
  `cleanoutHoursRequired` from the actually-used plant/harvest machines; add a test that a paid
  implement cleanout flips `cleanout` for an ip_corn lot.

---

## MEDIUM

### F5 — The failed-lot discount path is dead except for the canola feed diversion

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (lines 1248-1266, 1372); `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`
  (line 370); `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` (line 342).
- **Why:** the handler returns `IDENTITY_GATES_FAILED` before computing `passedSpec`, and then
  sets `passedSpec = usesPersistedGates && gates?.allMet === true` — so the helper is always
  called with `passedSpec: true`. Only the `canola_oil` + `diversion:'feed'` branch pays
  `failedLotPriceCents`.
- **Probe:** canola fixture → `NO DIVERSION: IDENTITY_GATES_FAILED`;
  `FEED DIVERSION: OK, failedPriceCentsPerBu: 1010 (1050-40), grade:'feed', cashDelta:101000`.
  Pure helper: 1,000 bu at 500c → 460,000c failed vs 1,000,000c conforming.
- **Fix:** make the failed-lot behaviour explicit — either apply `failedLotPriceCents` in the
  gate-failure branch (with a grade downgrade) for all programmes, or correct the published
  "failed lots are paid commodity less 40c" traps to say failed lots are rejected.

### F6 — Contract mechanics are partly decorative

- **Where:** `sign_specialty_contract` (lines 424-470), `settle_specialty_contract`
  (lines 1054-1065, 1512-1555), `specialtyShortfallCents` (specialty-contracts.ts line 1125).
- **Why:**
  - `deliveryDay` is caller-chosen (1..365) and can override the programme's published day.
  - The sign response spreads `...terms` over the contract fields, so a `deliveryDay:200`
    commitment is echoed as the programme default 240 (probe `contract-gate.ts`,
    persisted 200 vs reported 240).
  - The contract's `premiumCentsPerBu` is stored but the settlement re-derives it from the
    programme table.
  - `committedQuantity` shortfall only prices for `florist_recurring`; `ip_corn` and
    `ethanol_processor` always report `shortfallPenaltyCents: 0`.
  - No buyer-standing update exists anywhere in `markets-specialty.ts`.
- **Fix:** return the committed `deliveryDay`; validate caller delivery days; price from the
  contract after clamping; add shortfall bands for non-florist programmes or drop the
  `committedQuantity` field from them; add the standing delta the traps promise.

### F7 — The IP premium cap exists only in the tool, and one programme exceeds it

- **Where:** `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`
  (line 370), `#specialtyProgrammePremiumCentsPerBu` (line 1067);
  `src/farmbench/engine/market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU` (line 909);
  `src/farmbench/tools/registry/markets-specialty.ts` lines 1512-1516.
- **Why:** the helper does not clamp. Pure probe: `ipPremiumCentsPerBu: 800` → `1,300,000c` for
  1,000 bu. `premium_alfalfa` publishes 800c against a 500c cap, so its headline premium is
  unreachable and would be silently clipped.
- **Fix:** clamp inside `identityPreservedSettlementCents` and reconcile
  `premium_alfalfa`'s published premium with the 500c cap.

### F8 — No read surface for a signed specialty contract

- **Where:** `markets-specialty.ts` (no `get_specialty_contract` tool); `observe-views.ts`
  (no contract slice).
- **Why:** after signing, the only observable trace is a `specialty_delivery` deadline within
  60 days with `amountCents:null`. The agent cannot read its premium, committed quantity,
  document status or settled lots.
- **Fix:** expose a contract readout (or observation slice) listing the signed contract,
  documents filed/missing, premium, remaining commitment and delivery window.

---

## LOW

### F9 — `specialtyContractDeadlines` has no caller

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts`, line 109.
- **Why:** it is an exported helper that duplicates the loop in
  `observe-alerts.ts#namedDeadlines` (lines 858-873). No caller exists in `src/`.
- **Fix:** wire it into `namedDeadlines` or delete it.

### F10 — `allMet` folds the string `cleanoutEvidence` into a boolean AND

- **Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, line 1276.
- **Fix:** build `allMet` from the boolean gate fields explicitly.

### F11 — Settlement accepts a caller `contractKind` to pick the programme

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts` lines 1110-1114.
- **Fix:** derive the programme from the persisted lot/field identity or the signed contract
  only.

### F12 — `contaminationDowngrade` reads a caller `contaminated` flag

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts` lines 1388-1391.
- **Fix:** derive the contamination state from persisted lot state (e.g. the shared
  `lotGradeHoldQuarantineBlock` / quality truth) instead of the caller boolean.

---

## Implementation status (re-verified 2026-12-30)

Every finding below is implemented in the current tree and verified by a targeted
regression test and/or a re-run of the audit's fixed-seed probe. No finding is left
partial.

### F1 — BLOCKER — seed chain unreachable for a harvested lot

- **Status:** Implemented and verified.
- **Changed:**
  - `src/farmbench/tools/registry/markets-specialty.ts#seedChainForLot` now matches
    the harvest order by `L-${order.id}` **or** the lot's persisted `fieldId`, resolves
    the plant order by field/crop/seed, reads the zone/field stand `seedLotId`, and
    falls back to a synthetic seed lot built from the plant order's `seedLotSnapshot`
    when the seed lot has been fully consumed.
  - `src/farmbench/tools/registry-work-order-planting.ts#plantSeedLotSnapshotFor`
    snapshots the drawn-down seed lot's identity; both the standard
    (`createPlantingWorkOrder`) and zoned (`createZonedPlantingWorkOrder`) plant paths
    persist the actual `seedLotId` (including auto-selected lots) and the snapshot.
  - `src/farmbench/engine/scheduler/work-orders.ts` (`WorkOrderEffectData` plant
    variant) adds `seedLotSnapshot`.
  - `src/farmbench/engine/harvest.ts` (`HarvestLotInput.seedLotId` and
    `harvestToInventory`) carries `seedLotId` onto the harvested lot;
    `src/farmbench/engine/crop-completion-harvest.ts` and
    `src/farmbench/engine/crop-zones.ts` populate it from the plant order / zone stand.
- **Evidence:** new test
  `tests/unit/engine/ip-identity-preserved-settlement.test.ts` — "planted seed chain
  reaches the gates and settles a capped premium" (plant seed-corn → harvest →
  cleanout → isolation → sample → settle OK, `gates.allMet: true`,
  `approvedSkuId: 'seed-corn'`, `offTypePct: 0.01`). Re-run
  `run/probe-identity-preserved.ts IP_CORN`: sample gates all `true`, settle `OK`,
  `ipPremiumCentsPerBu: 50`.

### F2 — HIGH — premium paid with no signed contract

- **Status:** Implemented and verified.
- **Changed:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  returns `SPECIALTY_PROGRAMME_REQUIRED` (`enablingTool: 'sign_specialty_contract'`,
  `settlementCents: 0`) whenever a programme is resolved from persisted state and no
  signed contract is bound. Document, already-settled and delivery-window checks run
  for the bound contract; the window check now compares the contract's
  `deliveryYearIndex` ordinal, not day-of-year alone.
- **Evidence:** new test "a gate-waived lot still needs a signed contract for the
  premium"; re-run `run/probe-identity-preserved.ts NOCONTRACT` now returns
  `SPECIALTY_PROGRAMME_REQUIRED`, `cashDelta: 0`, no contract created.

### F3 — HIGH — observation misses specialty identity, gates, sample and levers

- **Status:** Implemented and verified.
- **Changed:**
  - `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` filters lots on
    `lot.specialtyIdentity?.programmeId ?? lot.programmeId` (plus malting grade),
    publishes per-lot `gates`, `failed`, `sampleId`, `cleanoutEvidence`,
    `premiumCentsPerBu` and the failing gate's `enablingTool`, and attaches the
    credentials slice whenever a signed specialty contract exists.
  - `src/farmbench/engine/observe.ts#SalesObservation` type extended accordingly.
  - `src/farmbench/engine/profit-opportunities.ts` `specialty_sale` and
    `sell_specialty_ip` read `lot.specialtyIdentity?.programmeId` and
    `extendedSystems.signedSpecialtyContracts.contracts`.
- **Evidence:** new test "observation publishes identity gates, samples and signed
  contracts"; re-run `run/probe-identity-preserved.ts IP_CORN`: `credentialsPresent:
  true`, `identityPreserved[0].gates.allMet: true`, `sampleId` and `failed` present.

### F4 — MEDIUM — cleanout ignores plant/harvest machines and paid cleanout

- **Status:** Implemented and verified.
- **Changed:**
  - `markets-specialty.ts#deriveIdentityRecord` collects the plant order's
    `configuredAttachmentId` or `machineId ?? lastMachineId`, and counts a machine clean
    when either the sprayer-hygiene seam or `state.machinery.machines` records a
    current-year `lastCleanoutYearIndex`/`lastCleanoutDay`.
  - `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry` now
    publishes a closed `inputSchema` (`machineId`/`machine_id`/`implementId`/
    `implement_id`/worker/operator) and accepts combines in `CLEANABLE_KINDS`.
- **Evidence:** new test "planted seed chain…" asserts paid `clean_implement` on the
  planter and combine returns `OK`, producing `cleanoutHoursLogged: 4`,
  `cleanoutHoursRequired: 4`, `cleanoutEvidence: 'met'`. Probe IP_CORN agrees.

### F5 — MEDIUM — failed-lot discount dead outside canola

- **Status:** Implemented and verified.
- **Changed:** `settle_specialty_contract` now accepts `diversion: 'feed'` for every
  programme with a commodity quote, paying `failedLotPriceCents` at grade `feed`; the
  default remains fail-closed `IDENTITY_GATES_FAILED`. Published traps for `ip_corn`,
  `ip_soybean`, `food_grade_dry_bean` and `canola_oil` in `specialty-contracts.ts` now
  state the rejection/feed-diversion semantics.
- **Evidence:** new test "a failed lot takes the 40-cent feed diversion for any
  programme" (`failedPriceCentsPerBu: 460`, `payableCents: 46_000`); existing CAN-16
  canola tests still pass.

### F6 — MEDIUM — contract mechanics partly decorative

- **Status:** Implemented and verified.
- **Changed:**
  - `sign_specialty_contract` rejects a `deliveryDay` earlier than the programme's
    published day and returns the committed `deliveryDay`, `premiumCentsPerBu` and
    `committedQuantity` (terms spread first, contract fields on top).
  - `settle_specialty_contract` prices the premium from the bound contract (clamped),
    prices shortfall for every known programme (`DEFAULT_SHORTFALL_PENALTY_CENTS_PER_UNIT`
    = 15 in `specialty-contracts.ts`), returns `committedQuantity`/`remainingCommitment`,
    and moves counterparty standing down on late or short deliveries
    (`counterpartyStandingDelta` / `counterpartyStanding` on the response).
  - `settle` schema now types `reserveSlot`, `passedSpec`, `cleanoutHours*`,
    `offTypePct`, `isolationDistanceM`, `contaminated`, `variety`, `varietyApproved` and
    `grade` so caller override attempts reach `ignoredArgs` instead of failing schema
    validation.
- **Evidence:** new tests "signing echoes the committed day and refuses a day before the
  window", "settlement prices from the contract premium and charges non-florist
  shortfall", "a late delivery moves counterparty standing down".
- **Intentional behavior change:** an early delivery day is rejected; non-florist
  shortfall is now priced at 15 cents/unit; late/short specialty deliveries move
  counterparty standing.

### F7 — MEDIUM — IP premium cap only in the tool; alfalfa over cap

- **Status:** Implemented and verified.
- **Changed:** `MAX_IP_PREMIUM_CENTS_PER_BU` (500) moved to `specialty-contracts.ts`
  (re-exported from `market-sale-paths.ts`), `identityPreservedSettlementCents` clamps
  via `clampIpPremiumCentsPerBu`, and `premium_alfalfa` publishes 500.
- **Evidence:** pure test in the new regression file (`identityPreservedSettlementCents`
  with 800 → 1,000,000; `specialtyProgrammePremiumCentsPerBu('premium_alfalfa')` → 500);
  probe PURE matches.
- **Intentional behavior change:** `premium_alfalfa` headline premium is 500 (was 800).

### F8 — MEDIUM — no read surface for a signed specialty contract

- **Status:** Implemented and verified.
- **Changed:** `observe-views.ts` publishes `sales.credentials.specialtyContracts` with
  contract id, programme, status, delivery window/days, premium, committed quantity and
  committed premium, documents filed/missing, settled lot ids and the enabling tool;
  surfaced regardless of the 60-day deadline horizon.
- **Evidence:** new test "observation publishes identity gates, samples and signed
  contracts" (contract 60 days out still visible); `specialtyContractDeadlines` also
  prices `amountCents` from the committed premium.

### F9 — LOW — `specialtyContractDeadlines` has no caller

- **Status:** Implemented and verified.
- **Changed:** moved the helper to `specialty-contracts.ts#specialtyContractDeadlines`
  (re-exported from `markets-specialty.ts`), wired `observe-alerts.ts#namedDeadlines`
  to it, and priced `amountCents` from the contract's committed premium.
- **Evidence:** `tests/unit/w3-apiary.test.ts` passes; `lat check` resolves the new
  references.

### F10 — LOW — `allMet` folded a string into the AND

- **Status:** Implemented and verified.
- **Changed:** `specialtyIdentityGates#allMet` is an explicit conjunction of the six
  boolean gates; `specialtyIdentityFailures` iterates the boolean gate list only.
- **Evidence:** pure test "pure helpers clamp the premium and keep allMet boolean";
  existing gate tests pass.

### F11 — LOW — settlement accepted a caller `contractKind` as programme selector

- **Status:** Implemented and verified.
- **Changed:** settlement derives `programmeId` only from the bound contract or
  persisted lot/field identity; a caller `contractKind` that differs from the bound
  contract is echoed in `ignoredArgs`.
- **Evidence:** new test "a caller contractKind cannot pick a different programme at
  settlement" (`ipPremiumCentsPerBu: 25`, `ignoredArgs` includes `contractKind`).

### F12 — LOW — `contaminationDowngrade` read a caller flag

- **Status:** Implemented and verified.
- **Changed:** settlement derives contamination from persisted lot state
  (`fusariumRejected`, `donRiskPct >= MALTING_DON_REJECT_RISK_PCT`, persisted egg
  contamination) and echoes a caller `contaminated` attempt in `ignoredArgs`.
- **Evidence:** new test "contamination downgrade comes from persisted lot state".

### Artifact note

Behavior changes (observation shape, `premium_alfalfa` premium, shortfall and delivery
window semantics, feed diversion) may make golden/reference-year artifacts and generated
tool-doc reference JSON stale. Per the task constraints these were not regenerated here;
the affected comparisons should be refreshed by their owning commands in the normal
pipeline.
