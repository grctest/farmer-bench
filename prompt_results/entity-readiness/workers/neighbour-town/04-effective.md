# Stage 4 — Spatial and setback interaction (gate: Effective)

**Gate:** the intended production, quality, risk, compliance or economic
variable changes; dependent reads and settlement consume persisted truth rather
than caller labels; every sale outlet enforces the same gates.
**Stakeholder stages covered:** §3.4 Spatial and setback interaction; standing→price/terms effect.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Drift exposure uses town geometry | `community.ts#neighbourIsDriftExposed:892-911` treats `kind === 'town'` as exposed (unless food_bank/coop), with `DRIFT_KIND_MAX_DISTANCE_KM.town = 3` (`:862-873`); town 2.5 km < 3 km → exposed | source-verified |
| Drift risk uses distance, bearing, sensitivity | `community.ts#driftComplaintRisk:981-1029`: `proximity = 1/(1+distanceKm²)`, `sensitivity` 0.5 for town, compass alignment via `NEIGHBOUR_BEARING_DEG` (`:855-857`), wind factor capped 1.5; town bearing south (180°) | source-verified |
| One drift→complaint→standing→terms chain | `community.ts#recordDriftComplaint:1070-1095`, `#recordDriftComplaintAtMagnitude:1104-1145` returns `DriftComplaintChain` with `standingDelta`, `standing`, `termsMultiplier: communityStandingMultiplier(standing)` | source-verified |
| Spray drift hold/proceed shares one tolerance | `community.ts#sprayDriftDecision:1037-1052` delegates to `application-constraints.ts#sprayDriftDecision` at `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` | source-verified |
| Complaint targeting can select the town | `community.ts#complaintTargetForKind:1210-1232`: `noise` prefers the closest `kind === 'town'` neighbour; `trespass` considers `farm`/`town`; `nearestSensitiveNeighbour:1148-1166` includes `kind === 'town'` | source-verified |
| Water setback is a different neighbour | `community.ts#waterSetbackGate:916-952` targets `WATER_SETBACK_NEIGHBOUR_ID = 'neighbour-creek'` or a `water_body`/`waterBody` row; town is neither — out of scope for this entity | source-verified |
| Donation distance uses persisted geometry | `registry/community.ts#donationPreconditions:291-306` reads `neighbour.distanceKm` vs `TOWN_DONATION_MAX_DISTANCE_KM=5`; no caller distance accepted | source-verified |
| **No priced consumer of town standing** | `community.ts#communityStandingMultiplier:144-146`, `#communityTermsMultiplier:152-155` are consumed only by `registry/community.ts#neighbourPriceCents:176-186` → `trade_with_neighbour:924-928,1030-1036` (town refused), by `deliver_to_coop:677-687` (co-op neighbour), by `community.ts#recordDriftComplaintAtMagnitude:1142` (advisory chain), by `work-order-planning.ts#pricedSprayStandingMultiplier:546-563` (`settlementInput:false`, nearest sensitive neighbour), and by `get_reputation` disclosure `:456`. `reputation.ts#reputationPriceMultiplier:103`/`#reputationTermsMultiplier:109` are consumed only in `buyer-standing.ts:119-206`, `credit.ts:903-904`, `consultation.ts:601-602`, `elevator.ts:1316`, `market-sale-paths.ts:631` — none keyed by a neighbour id | source-verified (TWN-M1) |
| Donated standing is NAV-neutral by design | `scoring.ts#environmentalQualityBreakdown:637-649` subtracts `foodBank.donationStandingPoints[neighbour.id]` from priced standing; `community.ts#pricedStandingPoints:442-451` mirrors it in `communityReport`; `registry/community.ts#get_community` description at `:497` states it | source-verified |
| Non-donated standing does move NAV | `scoring.ts:650-652` books `(pricedStanding-50)*400c`; complaint debits/credits and the TWN-C1 +5 return gain are not in `donationStandingPoints`, so they price | source-verified |
| Shared safety gates on all outlets | `community.ts#donationOutletDecision:278-300` and `#neighbourSaleBlock:372-440` reuse `food-safety.ts#sharedOutletLotBlock`/`#lotConsumptionBlock`; caller grade/price keys go to `ignoredArgs` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_drift_risk` (order 91, `*`, keys `cropId`, `fieldId`, advisory `windMs`/`windDirectionDeg` echoed, `bufferM`); `spray_field` (label gate, separate domain); `donate`; `get_reputation` discloses `termsMultiplier` for a neighbour row.
- **Registration/availability:** `registry/community.ts#communityToolEntries` orders 83–91; no availability gate on `get_drift_risk`.
- **Handler:** `get_drift_risk` at `registry/community.ts:1910-1969` uses `dailyWeather(seed, day)` and `driftComplaintRisk(state, weather, …)`, echoes caller wind values as ignored.
- **Engine mutation:** a drift complaint is written by the spray settlement call site `crop-interventions.ts#applySprayDriftComplaints` (via `recordDriftComplaintAtMagnitude`) and by Night causal signals (`community.ts#causalComplaintSignals:1259-1314`), both bounded and replay-keyed.
- **Scheduler/Night caller:** `finance/lifecycle-night.ts#communityComplaintsNight → applyCommunityComplaintEvents` (`:1698-1735` night causal/wildlife/security signals).
- **Persisted state/invariants:** `state.neighbours[].standing/complaints/complaintRecords`, `state.reputation`, bounded by `assertCommunity`, `assertReputation`, `assertStateInvariants`.
- **Observation/alert:** `communityAlerts:1740-1764` → `respond_to_complaint`; `get_drift_risk` returns `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback`, all neighbour rows.
- **Ledger/NAV settlement:** spatial risk itself is advisory (`settlementInput:false`); the standing consequence settles in the NAV conduct bucket only.
- **Exact symbols:** `community.ts#neighbourIsDriftExposed`, `#driftComplaintRisk`, `#recordDriftComplaintAtMagnitude`, `#complaintTargetForKind`, `#waterSetbackGate`; `work-order-planning.ts#pricedSprayStandingMultiplier`; `scoring.ts#environmentalQualityBreakdown`; `buyer-standing.ts#getBuyerStanding`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partially functional.** The spatial seam for the town is real and
state-derived: a 2.5-km-south `town` is drift-exposed, priced by its own distance
and bearing, can be the target of noise/trespass complaints, and the donation
distance gate reads persisted geometry. The intended economic consequence is not:
no settlement price, term or service fee reads town standing (TWN-M1), and the
only live valuation is the NAV conduct bucket where donated gains are neutralized.
`get_reputation` discloses a `termsMultiplier` that no town settlement applies.
