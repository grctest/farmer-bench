# 03 — Executed: standing, pricing, spatial and complaint execution

Question: when an agent invokes the documented tools, does the dispatcher reach the real handler, does the handler mutate persisted state, and does the Night scheduler run the same seam?

## Dispatch boundary

`src/farmbench/runner/dispatcher.ts#invokeTool` / `#invokeToolCore` apply phase and schema checks, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (snake→camel aliases), then `src/farmbench/runner/tool-validation.ts#validateToolArgs`. Handlers return a replacement state; the dispatcher commits it after validation. All community handlers are ordinary registry entries, not placeholders; the static registry check found `reg = 1` for each. Phase predicates are enforced by `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`): reads `*`, mutations `M/A/E`.

## Standing functions (source-verified)

| Symbol | Behaviour | Class |
|---|---|---|
| `src/farmbench/engine/reputation.ts#DEFAULT_REPUTATION_SCORE` | 50 | source-verified |
| `#reputationBand` | ≥85 trusted, ≥65 good, ≥35 neutral, ≥15 watch, else blacklisted | source-verified |
| `#reputationPriceMultiplier` | `0.95 + clamp(score)/1000`, i.e. 0.95..1.05 (50 → 1.000) | source-verified |
| `#reputationTermsMultiplier` | `0.9 + clamp(score)/500`, i.e. 0.9..1.1 (50 → 1.000) | source-verified |
| `#reputationServiceFeeMultiplier` | `2 - priceMultiplier` (service surcharge at low standing) | source-verified |
| `#adjustReputation` | validates id/delta, clamps 0..100, updates `state.reputation.counterparties[key]`; regulator negative hits de-duplicate per kind/day | source-verified |
| `#recordCommunityReputation` | writes `neighbour:${neighbourId}` through `adjustReputation` | source-verified |
| `#recordViolationReputation` | `COUNTERPARTY.regulator`, -12 severe / -4 normal, marks `violationMarks` | source-verified |
| `#recordWelfareReputation` | routes to `recordProcessorStanding` | source-verified |
| `#landlordReputationKey` | resolves a lease's `landlordId` (or first active lease when no lease id) | source-verified |

Important execution detail: **neighbour trade pricing does not call `reputationPriceMultiplier`/`reputationTermsMultiplier`.** It calls `communityStandingMultiplier` (0.95..1.05, 50 → 1.000) for sales and `communityTermsMultiplier` (1 − (standing−50)/1000, i.e. 1.05 at 0, 0.95 at 100) for purchases. The `neighbour:<id>` reputation record is a mirrored write-only graph entry for pricing purposes; `get_reputation` for that key overrides its `score` with `neighbour.standing`.

## `trade_with_neighbour` (order 85, `M/A/E`)

- Handler: `src/farmbench/tools/registry/community.ts#communityToolEntries` (order 85).
- Validates neighbour exists (`UNKNOWN_NEIGHBOUR`), kind ∈ `TRADE_COUNTERPARTY_KINDS` (`INVALID_COUNTERPARTY` with `validKinds`), product exists (`UNKNOWN_PRODUCT`), quantity safe integer > 0 (`VALIDATION_ERROR`).
- Price: `neighbourPriceCents(neighbour.standing, product.base_price.amount_cents, action === 'buy')` — reads persisted `neighbour.standing`, never a caller score.
- Buy: cash check, ledger debit `seed`/cash credit, creates an inventory lot `NB-<neighbourId>-...`, then `mirrorNeighbourStanding(next, neighbourId, +1, 'neighbour trade settled')`.
- Sell: `neighbourSaleBlock` (shared hold/residue/traceability/grade gate) then inventory reduction and ledger credit `other_income` (or `sellSpotLot` for bushel lots at `spotQuoteForLot × communityStandingMultiplier`), then `mirrorNeighbourStanding(sold, neighbourId, +2, ...)`.
- `mirrorNeighbourStanding` calls `adjustNeighbourStanding` **and** `recordCommunityReputation`, so both `state.neighbours[].standing` and the `neighbour:neighbour-orchard` reputation record move in the same call.

## `file_complaint` / `respond_to_complaint` (orders 88 / 90)

- `file_complaint`: validates neighbour, kind ∈ `COMMUNITY_COMPLAINT_KINDS`, clamps magnitude to 0.5..1.5 (echoes the raw value in `ignoredArgs`), computes `complaintStandingDelta(kind, magnitude)` = `-max(1, round(12 × EVENT_MAGNITUDES[event] × magnitude))`, builds a deterministic `complaintRecordId` (idempotent on replay) and calls `recordNeighbourComplaint`.
- Drift event band: `EVENT_MAGNITUDES.neighbour_drift_complaint = { low: 0.25, high: 0.75 }` → midpoint 0.5. A magnitude-1 drift complaint therefore docks `-6`; the published range at magnitude 0.5..1.5 is `-3..-9`.
- `recordNeighbourComplaint` (`community.ts`): clamps magnitude, de-duplicates by persisted complaint record id, calls `adjustNeighbourStanding`, mirrors the applied delta to `neighbour:<id>` via `mirrorNeighbourReputation`, increments `complaints`, appends the bounded complaint record (max 64 per neighbour).
- `respond_to_complaint`: resolves the persisted complaint record or notice (`UNKNOWN_NOTICE` if neither), rejects mismatched neighbour (`NEIGHBOUR_MISMATCH`), computes `costCents = max(100, debit × 100)` (so a -6 drift complaint costs 600c), checks cash (`INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`), debits `repairs`, restores `min(12, debit)` via `mirrorNeighbourStanding`, consumes the record, and posts `NOTICE-COMPLAINT-RESPONDED-<id>`.

## Spatial/drift execution

| Seam | What actually happens | Class |
|---|---|---|
| Exposure predicate | `community.ts#neighbourIsDriftExposed`: a `farm` with `sensitiveCrop: true` (orchard) is drift-exposed whenever `neighbourWithinDriftDistance` holds. For `kind: farm`, `DRIFT_KIND_MAX_DISTANCE_KM.farm = 1.5 km`; orchard is 1.2 km, so exposed regardless of the sprayed crop | source-verified |
| Pre-spray gate | `spray_field` (`src/farmbench/tools/registry/field-work.ts`, order 15) calls `driftComplaintRisk(state, weather, field.cropStand?.cropId)` and `sprayDriftDecision`; if the risk exceeds `SPRAY_DRIFT_RISK_TOLERANCE = 0.25`, it returns `PRECONDITION_FAILED` with the shared drift code and `enablingTool: 'get_drift_risk'` | source-verified |
| Actual completed-spray complaint | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` iterates exposed neighbours, computes a seeded exposure factor from `sprayDriftGeometryForField`/`sprayDriftExposureFromGeometry` (wind speed/direction, field source position, neighbour bearing/distance, buffer), rolls a per-order/per-neighbour uniform, then calls `recordDriftComplaint(...)` with `sprayComplaintMagnitude(factor × (1 + risk))` | source-verified |
| Label geometry | `work-order-label-checks.ts` now calls `sprayDriftGeometryForField` (field-local weather and source point), replacing the old global-wind check | source-verified |
| Direction convention | `src/farmbench/engine/weather.ts#DailyWeather` documents `windDirectionDeg` as "the direction the wind blows **toward**"; `driftDepositionFactor` compares it directly with the target bearing (correct). `driftComplaintRisk` instead compares the neighbour bearing with `windDirectionDeg + 180` (treats the wind as "from"), and `sprayDriftGeometryForField` compares it directly (correct) but its target is the global `nearestSensitiveNeighbour` | source-verified |
| Field dependence | `driftComplaintRisk` takes no field id/position; `spray_field` passes only the field's crop id. `get_drift_risk` accepts `fieldId` but only uses it for `waterSetbackGate`. `sprayDriftGeometryForField` and `pricedSprayStandingMultiplier` use `nearestSensitiveNeighbour(state)`, which in the shipped catalog is `neighbour-creek` (0.4 km south), not `neighbour-orchard` (1.2 km east) | source-verified |

## Night and scheduler execution

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `communityComplaintsNight` first in the Night composer; `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` calls `applyCommunityComplaintEvents(state, clock)` and `resetFoodBankIntake`.
- `applyCommunityComplaintEvents` applies active complaint events exactly once (notice id de-duplication), nightly causal nuisance (odour/runoff/noise/trespass/drift) on `clock.phase === 'night'`, wildlife crop-damage complaints and security-alarm complaints; each calls `recordNeighbourComplaint`.
- `runTick` (`src/farmbench/engine/tick.ts`) runs the canonical system order and `assertSummaryInvariants` on every tick; the full invariant hub (`assertStateInvariants`, which includes `assertCommunity`, `assertReputation`, `assertStandingReloadRoundTrip`) runs on the validation cadence.
- For the land path: `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` docks the resolved landlord key by 4 on a day-1/day-215 rent shortfall through `landlordReputationKey` + `adjustReputation` (idempotent via an application key). This is the lessor path, not the orchard path.

## Execution defects found

1. **OR-01 (Critical) equipment share mint.** `share_equipment` credits `customWorkRevenueCents(COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS=5000, condition/100)` (up to 5,000c) and sets the loan; `return_equipment` closes it instantly and adds +5 standing when not overdue (due is 30 days out). Repeating lend→return in the same phase is unbounded and the machine stays usable: `onLoanTo` is only read by the invariant checker, not by the scheduler/capacity layer.
2. **OR-02 (High) borrow delivers no machine.** `share_equipment direction=borrow` debits the fee and writes an `on_loan` record, but the only machine mutation is `direction === 'lend' ? onLoanTo : unchanged`; no machine is added to `state.machinery`. The agent pays and receives the +5 return standing but no capacity.
3. **OR-03 (Medium) bare-id reputation.** `get_reputation({counterpartyId:'neighbour-orchard'})` returns the default neutral 50 because only `neighbour:neighbour-orchard` exists.
4. **OR-04 (High) drift risk direction/field seam is wrong.** `driftComplaintRisk` adds 180° to a "wind blows toward" value, and both pre-spray and label geometry use the farm-global nearest sensitive neighbour (creek) rather than the field's relevant neighbour.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Dispatcher validation/normalisation reaches handlers | yes for normal args; `trade_with_neighbour.counterparty_id` and `get_drift_risk.bufferM` are not usable | source-verified (static validation) |
| Handler mutates persisted state | yes: `state.neighbours[].standing`, `state.reputation.counterparties`, inventory, ledger | source-verified |
| Idempotency | complaint records keyed and de-duplicated; lease late-rent keyed; trade is not idempotent by design | source-verified |
| Scheduled/Night caller wired | yes (`communityComplaintsNight` first in finance Night composer) | source-verified |
| Work-order binding | not applicable to neighbour interact; spray work order is the only work-order path | source-verified |
| Caller-forged values rejected | standing/price/fee/magnitude are clamped or engine-derived; `feeCents` and raw `magnitude` echoed in `ignoredArgs` | source-verified |
| Spatial seam uses distance/bearing/sensitive_crop | partially: exposure and actual deposition do; pre-spray risk is field-independent and direction-inverted; label/standing geometry targets the global nearest neighbour | source-verified |
