# Gate 6 — Observable and actionable

Verdict: **Pass** for poultry/chore notices.

| Trace field | Value |
|---|---|
| Alerts | `poultryAlerts` (poultry.ts:723): coop missing (create_housing), eggs-per-batch hint, placement due (high), hatch due (medium), molt, shell <80, light <14h. |
| Next actions | `poultryNextActions` (:878): register/place/light/collect/sell with `enablingTool`. |
| Chore notices | `SPECIES_CHORE_MISSED` (species-husbandry.ts:992-1002) with overdue days. |
| Sale gate codes | `LIVESTOCK_SALE_GATE_CODES` (livestock-sale-gate.ts:67), incl `IMMATURE_BATCH` with days/weight remaining (:655-665) and `CLINICAL_SICK` (:443). |
| Deadline | maturity days remaining published; late-sale flag after `daysToMarket + 14` (:670-673). |
| careStatus | `care.ts` unreadable in this environment → **not verifiable**. |
| Evidence class | **source-verified** for alert/gate codes; care status unverified. |
