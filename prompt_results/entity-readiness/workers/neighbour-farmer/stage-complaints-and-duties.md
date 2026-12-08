# Stages 7, 8 and 9 — Safety/complaints/health; performance/coaching/autonomy; trade, lend/borrow, donation

## Verdict
- Stage 7 (complaints/relationship health): **Partially functional** (enhancement pass: was "fully functional"; complaint paths do not mirror the neighbour reputation graph, NEW-01).
- Stage 8 (performance/coaching/autonomy): **Partially functional**.
- Stage 9 (trade, lend/borrow, donation): **Partially functional** (enhancement pass: was "fully functional"; equipment share credits standing at lend and the return obligation is unenforced, NEW-02).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | drift | `driftComplaintRisk`, `recordDriftComplaint` | community | standing debit, complaint count | Night causal signal | neighbours | `SPRAY_DRIFT_COMPLAINT` | terms multiplier | `community.ts:743,827` | source-verified |
| 7 | complaint record | `recordNeighbourComplaint` | community | bounded delta -12 scaled, complaints+1 | events/Night | neighbours | `COMMUNITY_COMPLAINT` | terms | `community.ts:625` | source-verified |
| 7 | `file_complaint` | neighbour id | community registry | lowers that neighbour standing | — | neighbours | notice | terms | `tools/registry/community.ts:1568` | source-verified |
| 7 | `respond_to_complaint` | complaint exists | community registry | resolves/mitigates | — | neighbours | recovery | terms | `tools/registry/community.ts:1711` | source-verified |
| 8 | standing visibility | `communityReport`, `communityObservationBlock`, `communityAlerts` | community | none | tick | standing/band | alerts with `respond_to_complaint` | NAV neutralized | `community.ts:476,1239,1471` | source-verified |
| 9 | `donate` | counterparty kind food_bank/town, distance | community registry | inventory/cash transfer, intake cap | Night reset | foodBank state | standing credit | no NAV credit | `tools/registry/community.ts:1346`; `community.ts:252,341` | source-verified |
| 9 | donation outlet gate | `donationOutletDecision` | community | refuses held/unsound | — | lot holds | refusal code | disposal cost | `community.ts:282` | source-verified |
| 9 | equipment lend/borrow | `share_equipment`, `return_equipment` | community registry | loan + machine state + fee | — | `communityEquipmentLoans` | status | cash fee | `tools/registry/community.ts:1137,1267` | source-verified |

## Trace
A drift event becomes a persisted complaint chain: risk is measured from wind/geometry, the complaint
records a bounded standing debit and increments the complaint count, and the returned buyer-terms
multiplier is read from the post-complaint standing (`community.ts:827-896`). Night causal signals
(e.g. spray violations) file drift complaints too (`community.ts:1055-1063`). Both sides can
raise/resolve complaints through `file_complaint` and `respond_to_complaint`. Donations are capped
daily, neutralised in NAV by `pricedStandingPoints`, and gated by the same lot food-safety checks as
sales (`community.ts:252-357,464-473`). Equipment sharing persists a loan with condition and due
day and settles an engine-derived fee.

## Limits
- "Consistent good dealing measurably raises standing and a repaired relationship restores prices":
  `adjustNeighbourStanding` and the terms multiplier are real, but there is no separate coaching
  mechanic; recovery is via `respond_to_complaint`, `donate` and fair trade. Stage 8 is Partial
  because the "next enabling action" is advisory text in alerts rather than a scored performance
  loop.
