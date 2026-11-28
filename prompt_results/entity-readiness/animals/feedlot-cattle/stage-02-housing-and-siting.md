# Stage 2 — Housing and siting

Verdict: partial. Evidence: source-verified.

Best: clean, properly stocked pen with a suitable manure facility; worst: overcrowded/>60-head pen or a facility mismatched to CFO status. `facility_beef_confinement_barn` (600 head, is_cfo true) and `facility_beef_open_lot` (1,000 head, is_cfo false) are catalog data and are bound through `buyLivestock:1582-1599`; `HERD_HOUSING_CAPS.feedlot = 60` (`livestock-constants.ts:54`) is enforced by buy and tick/welfare. THI heat windows are alerted at `observe-alerts.ts:1188-1212,1800-1822`.

Gap (FF-F2): no single pre-commit tool field discloses `facilityId`, `isCfo`, `capacityHead`, `thiBand` or `penCondition`; the agent sees these only after placement or in separate readouts. Facility choice does affect manure handling/compliance through the nutrient seams.
