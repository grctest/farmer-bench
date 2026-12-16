# Stage 10 — Observation and alerts (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Field status | `get_field_status` publishes soil class, features (catalog fallback), flood/irrigation/program flags and condition | Pass |
| Auction read | `get_land_auctions` publishes parcels and lots with soil class and features | Pass |
| Observation | `buildObservation` with `MAX_OBSERVED_NOTICES`, near-term deadline horizon `NEAR_TERM_DEADLINE_DAYS` | Pass |
| Lease alerts | Notice-day, rent installment and renegotiation alerts | Pass |
| Zone briefing | `zoneBriefingAlerts` under realism | Pass |
| Next enabling tool | Tools and alerts name the enabling action | Pass |

Trace: `src/farmbench/engine/observe.ts#buildObservation`; `tools/registry/observability.ts#get_field_status`; `land-auctions.ts#get_land_auctions`. No finding.
