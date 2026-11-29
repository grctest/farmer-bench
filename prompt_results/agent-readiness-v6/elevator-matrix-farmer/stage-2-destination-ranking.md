# Stage 2 — Destination ranking

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `logistics.ts#get_elevator_matrix:757` | public ranking surface | source-verified |
| Reachable | `logistics.ts:798` ranking call | engine terms | source-verified |
| Executed | `#rankHaulDestinations:435` | internal helper, live callers `:798/:950/:1444` | source-verified |
| Effective | `engine/elevator.ts#elevatorBuyerAlternatives`, `#destinationRealizedPriceCents` | basis/premium/dockage/freight rank | source-verified |
| Observable | matrix response | ranked alternatives visible | source-verified |
| Settled | advisory (no posting at read) | source-verified |
| Repeatable | helper deterministic | source-verified |

## Complete trace

`get_elevator_matrix` ranks real lots/crops via `rankHaulDestinations`, engine `elevatorBuyerAlternatives`, `elevatorMoistureDisposition`, `destinationRealizedPriceCents`, shared receiving capacity and competitor bookings. No public `rank_haul_destinations` tool exists and the prompt forbids inventing one. Finding: **V30-02 (Low, verified absence)**.
