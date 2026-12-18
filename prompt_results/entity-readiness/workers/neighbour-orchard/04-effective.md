# Gate 4 — Effective (spatial & setback interaction)

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates. For this entity: a spray near the sensitive pumpkin crop must respect the documented drift/buffer seam using `distance_km`, `bearing`, `sensitive_crop` or `water_body` where required.

**Stakeholder stage 4** (Spatial and setback interaction) is covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Orchard's spatial flags feed drift exposure | `community.ts#neighbourIsDriftExposed` (~892–911) returns true for a `sensitiveCrop` or `beekeeper`/`water_body`/`town` neighbour within `neighbourWithinDriftDistance`; `DRIFT_KIND_MAX_DISTANCE_KM.farm = 1.5` (~860–883) covers orchard at 1.2 km | source-verified |
| Distance/bearing/sensitivity price the risk | `community.ts#driftComplaintRisk` (~981–1029): sensitivity 0.9 for `sensitiveCrop`, proximity `1/(1+distance²)` (~1008), bearing alignment from `NEIGHBOUR_BEARING_DEG` (~855–857, ~1010–1015), wind factor capped 1.5 | source-verified (committed-artifact formulas) |
| Real complaint settlement uses field geometry | `crop-interventions.ts#applySprayDriftComplaints` (~344–437) calls `sprayPassGeometry({seed, fieldId: field.id, day, baseBufferM})` (~358–366) and computes each neighbour's `targetM` from its bearing × distance (~382–388); files through `recordDriftComplaint(..., sprayComplaintMagnitude(factor*(1+risk)))` (~414–424) | source-verified |
| Hold/proceed decision is live | `field-work.ts#spray_field` (~392–416) hard-returns `PRECONDITION_FAILED` when `sprayDriftDecision(risk)` is `HOLD`; tolerance `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts#1033`); `community.ts#sprayDriftDecision` (~1037–1052) delegates to `application-constraints.ts#sprayDriftDecision` | source-verified |
| Pre-spray advisory/hold are field-blind — FAIL | `tools/registry/community.ts#get_drift_risk` (~1904–1967) passes `fieldId` only to `waterSetbackGate`; risk uses all-state `driftComplaintRisk(state, weather, sprayedCropId, bufferM)` with no field. `field-work.ts#spray_field` likewise passes only `cropId` to `driftComplaintRisk`. `neighbour-orchard` contributes identical risk to every field. **`NO-M4` (Medium)** | source-verified |
| Water setback seam is real but targets a different neighbour | `community.ts#waterSetbackGate` (~913–952) uses `WATER_SETBACK_NEIGHBOUR_ID = 'neighbour-creek'` / `waterBody` neighbours and field `distanceToWaterM`; its only caller is `get_drift_risk` (~1961), not a spray hard gate. Orchard has `water_body=false`, so this seam is out of orchard's direct path (cross-neighbour caveat) | source-verified |
| Sale outlets share the persisted gates | `community.ts#neighbourSaleBlock` (~372–440) reuses `food-safety.ts#lotConsumptionBlock`/`sharedOutletLotBlock`, graded/finished-good gates; used by `trade_with_neighbour`, `deliver_to_coop` and `donate`. Caller grade/price keys are ignored/echoed | source-verified |
| Borrow capacity effect is dead — FAIL | Equipment borrow charges cash but adds no machine; lent machine remains bindable. **`NO-M2` (High)** | source-verified |
| Sensitivity has no price term | `sensitive_crop` raises complaint risk only; trade uses common multipliers. **`NOR-A1` (Low)** | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_drift_risk` (action `get_drift_risk`, phase `*`, `cropId`/`crop`, `fieldId`/`field_id`, `bufferM`; advisory wind keys echoed in `ignoredArgs` ~1926–1932); `spray_field` (field_work, M/A/E) as the hard gate; `trade_with_neighbour` as the sale outlet.
- **Registration and availability predicate:** `get_drift_risk` is entry 91 in `communityToolEntries`, domain `community`, phase `*`; `spray_field` is in `fieldWorkToolEntries` with required args (`registry.ts#501–505`).
- **Handler:** `get_drift_risk` (~1910–1969) → `driftComplaintRisk`, `sprayDriftDecision`, `waterSetbackGate`, `neighboursForCrop` for the advisory; `spray_field` (~382–416) → `sprayDriftDecision` hard gate.
- **Engine mutation:** none from `get_drift_risk`; `spray_field` mutates inventory/chemicals and `applySprayDriftComplaints` files standing debits against exposed neighbours, including orchard when geometry says so.
- **Scheduler/Night caller:** work-order spray completion calls `applySprayWorkOrder` → `applySprayDriftComplaints` (`crop-operations.ts#1251`); Night `communityComplaintsNight` handles other causal complaints.
- **Persisted state and invariants:** notices `NOTICE-SPRAY-DRIFT-<order>-<neighbour>`, complaint records on `state.neighbours[]`, mirrored reputation; `assertCommunity`, `assertStateInvariants`.
- **Observation/alert:** `get_drift_risk` publishes `driftComplaintRisk`, `sprayDriftDecision`, `sprayedCropId`, `cropNeighbours`, `waterSetback`, `neighbours` and `enablingTool: 'spray_field'`.
- **Ledger/NAV settlement:** no cash from the advisory; complaint standing debits price into NAV at 400c/point (`scoring.ts#629–653`).
- **Exact source symbols:** `community.ts#driftComplaintRisk/#neighbourIsDriftExposed/#waterSetbackGate`, `crop-interventions.ts#applySprayDriftComplaints`, `field-work.ts#spray_field`, `tools/registry/community.ts#get_drift_risk`; **source-verified**.

## Assessment

**Partial.** The persisted spatial seam is real: orchard's 1.2 km east / sensitive-crop flags feed a seeded, field-aware complaint settlement, and the sale outlet reuses shared safety gates. Two defects break full effect: the pre-spray advisory *and* the hard hold use a farm-wide, field-blind risk (`NO-M4`), and the equipment share/borrow loop has no genuine capacity effect (`NO-M2`). The water setback is a cross-neighbour (`neighbour-creek`) caveat, not an orchard blocker. See [findings-and-fixes.md](findings-and-fixes.md). Runtime not re-probed.
