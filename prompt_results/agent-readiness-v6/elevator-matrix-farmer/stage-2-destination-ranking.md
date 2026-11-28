# Stage 2 — Destination ranking (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Ranking through `get_elevator_matrix` uses catalog buyer eligibility, engine basis/premium, moisture disposition, drying/shrink, freight, shared receiving capacity, competitor bookings and rank arithmetic; caller basis/premium are not settlement truth.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_elevator_matrix` (`*`) | `logistics.ts:757` | source-verified |
| Internal ranking | `logistics.ts#rankHaulDestinations:435`, callers `:798,950,1444` | source-verified |
| Buyer alternatives / price | `elevator.ts#elevatorBuyerAlternatives:585` / `#destinationRealizedPriceCents:1148` | source-verified |
| Moisture disposition | `elevator.ts#elevatorMoistureDisposition:362` | source-verified |
| Absence of public tool | `registry.ts#TOOL_REGISTRY` | source-verified |

## Complete trace

- **Public tool/action & schema:** `get_elevator_matrix` is the sole ranking surface; no public `rank_haul_destinations` entry (V30-02 verified absence).
- **Registration & availability:** `logistics.ts:757`, `phase:'*'`.
- **Handler:** builds ranked alternatives with engine-marked price and buyer terms.
- **Engine mutation:** none (advisory).
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** reads booked delivery bushels via `bookedDeliveryBu:530`.
- **Observation/alert:** enables `schedule_delivery`.
- **Ledger/NAV settlement:** n/a.
- **Exact source symbols:** `logistics.ts#rankHaulDestinations/#get_elevator_matrix`, `elevator.ts#elevatorBuyerAlternatives/#destinationRealizedPriceCents/#elevatorMoistureDisposition`.

**Finding:** V30-02 (Low) — verified absence only; ranking is correctly exposed and caller basis is ignored at settlement.
