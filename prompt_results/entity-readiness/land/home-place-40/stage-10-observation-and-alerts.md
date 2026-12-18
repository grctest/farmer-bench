# Stage 10 — Observation and alerts (`home_place_40`)

Verdict: **Partially functional**. The home place's features, lease deadlines, rent payables, zone briefings and notices are all projected, but two reads can mislead: the rent auction is advertised open while unbiddable (HP40-08) and `get_field_status` can show a catalog feature the engine has not persisted on the field (HP40-09). Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (1.5, `*`, `observe`) | always visible; no `dry_run` | `getFieldStatus` | none | none | reads `fields`, `soil`, `drainage`, `water`, `programsState` | parcelFeatures, soil, drainage, water budget, weed risk, trafficability, erosion, microclimate projection, market info | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Exposed | `get_land_auctions` (106, `*`) | always visible | inline | none | expired lots close on the lifecycle sweep | reads catalog + `landAuctions` | lots with rent/reserve/engine quote/neighbour preview/window | none | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Exposed | `get_lease_status` (29.6, `*`) | always visible | inline | none | none | reads agreements + notice applications | structure, rent, installments, notice/renewal days, `noticeMissed`, pending settlement quotes | none | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | source-verified |
| Executed | composed observation | `buildObservation` every round | `buildObservation` | none | none | `MAX_OBSERVED_NOTICES = 100` notices kept (actionable first, then recent); `NEAR_TERM_DEADLINE_DAYS = 3` marks near-term deadlines | deadlines include `lease:<id>:notice` with enabling tool `give_lease_notice` and `lease:<id>:renewal` with `get_lease_status`; `lease_rent` items name `get_upcoming_obligations`; zone alerts from `zoneBriefingAlerts` | cash-flow slice carries the same payables | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES`, `#NEAR_TERM_DEADLINE_DAYS` | source-verified |
| Executed | named deadlines | `observe-alerts.ts#namedDeadlines` | push helper validates the enabling tool against the registry | none | none | only persisted settlement inputs are pushed | lease notice/renewal, insurance, contracts, certifications, negotiations, rent installments | none | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified |
| Executed | zone briefings | `buildObservation` | `zoneBriefingAlerts` | none | none | empty without zones | cause-chain lines with severity and enabling tool | none | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified |

## What the agent sees on day 1 for the home place

- `parcelFeatures: ['home_yard','shed','hopper']`, `soilClass: 'B'`, soil water/N/P/K/pH, `trafficabilityReason`, `waterFilledPoreSpace`.
- Lease status: `annualRentCents 108000`, installments `[54000, 54000]`, `noticeDay 185`, `renewalDay 185`, `noticeFiledDay null`, and `noticeMissed: true` (the field means "no notice on file", not "past the deadline", even on day 1).
- Deadlines: `lease:home_place_40:notice` (day 185, `give_lease_notice`) and `lease:home_place_40:renewal` (day 185, `get_lease_status`); rent installments on days 1 and 215 in the current and next year.
- Auction: `auction_home_place_rent` listed, `isOpen` true only in the day 250–265 window, with features and soil class.

## Findings

- **HP40-08 (Medium, cross-ref stage 9)** The open home-place rent lot cannot be bid while the parcel is held; the readout gives no "already held" indication.
- **HP40-09 (Medium, cross-ref stages 1/2)** `get_field_status` prefers `catalogParcel.features` over `field.parcelFeatures`, so the readout can advertise `home_yard` while `ensureFieldWater` (which reads the field) sees no features on a re-acquired field.

Notes (not counted): `noticeMissed` is true before the notice day and stays true until a notice is filed; past deadlines remain in the deadline list with negative `daysUntil`. Both are noisy but not hidden.
