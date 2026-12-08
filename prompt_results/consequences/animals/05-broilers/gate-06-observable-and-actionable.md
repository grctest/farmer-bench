# Gate 6 — Observable and actionable

Verdict: **Pass** for poultry/chore notices.

| Trace field | Value |
|---|---|
| Alerts | `poultryAlerts` (poultry.ts:723): coop missing (create_housing), eggs-per-batch hint, placement due (high), hatch due (medium), molt, shell <80, light <14h. |
| Next actions | `poultryNextActions` (:878): register/place/light/collect/sell with `enablingTool`. |
| Chore notices | `SPECIES_CHORE_MISSED` (species-husbandry.ts:992-1002) with overdue days. |
| Sale gate codes | `LIVESTOCK_SALE_GATE_CODES` (livestock-sale-gate.ts:67), incl `IMMATURE_BATCH` with days/weight remaining (:655-665) and `CLINICAL_SICK` (:443). |
| Deadline | maturity days remaining published; late-sale flag after `daysToMarket + 14` (:670-673). |
| careStatus | Verified in the enhancement pass: `careStatus` (care.ts:402) publishes ledger-derived care ages; `herdIsNeglected` (:456) and `get_herd_status` consume it. The earlier "unreadable" note was an environment artifact. |
| Evidence class | **source-verified** for alert/gate codes and care status. |

Enhancement note: the placement/hatch/molt/shell/light alerts omit the structured
`enablingTool` that the housing and eggs-per-batch alerts carry (poultry.ts:774-813) - see
findings NEW-01.
