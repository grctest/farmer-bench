# Findings and fixes - `counterparty.elevator`, `elevator-staff`, `spot_elevator`

## ELEV-A1 - Prompt premise 'no named buyer person ID' is outdated (Low)

- Evidence: `spot_elevator` now carries `buyer_contact_id: elevator-staff` (`src/farmbench/catalog/data/markets/markets.json`) and `COUNTERPARTY.elevatorStaff` exists (`src/farmbench/engine/reputation.ts:25`).
- Fix: Update the prompt/lat text; do not report the absence as an open gap.
- Positive regression: Negotiation with the elevator resolves a concrete counterparty.
- Negative regression: n/a (documentation).

## ELEV-A2 - Two buyer identity keys (elevator and elevator-staff) need one standing authority (Low)

- Evidence: Sales may read `COUNTERPARTY.elevator` while negotiation reads `elevatorStaff`; the comment at `reputation.ts:18-25` says staff standing is the elevator's, but the mapping is not enforced.
- Fix: Add a resolver that maps staff to the elevator standing and an invariant covering both keys.
- Positive regression: A sale and a negotiation after one complaint show the same standing.
- Negative regression: An unknown staff id is rejected.
