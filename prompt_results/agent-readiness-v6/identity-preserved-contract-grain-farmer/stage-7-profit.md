# Stage 7 - Profit and repeatability

Whether the contract year can pay the premium above seed, nitrogen, isolation, cleanout, compliance, storage and delivery costs; second conforming/failed-lot cycles; terminal invariants. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Cost capture | Seed, nitrogen/sprays, work orders, sprayer cleanout, storage and licence fines all post to the ledger | `inputsToolEntries`; `crop-operations.ts`; `sprayer-hygiene.ts`; `markets-specialty.ts#postLicenceFine` | source-verified | Pass |
| Premium capture | The IP premium is in the posted settlement cash, not a report-only number | `markets-specialty.ts:1384-1417` | source-verified | Pass |
| Failed-lot cycle | A failed lot settles at the failed-lot price (or the documented canola feed diversion) and keeps its lot id | `specialty-contracts.ts#failedLotPriceCents`; `markets-specialty.ts:1166-1235` | source-verified | Pass |
| Second cycle | A new signed contract or a second lot repeats the path; settled lots are recorded against the contract so the same lot cannot settle twice | `markets-specialty.ts:1039-1045,492-517` | source-verified | Pass |
| Delivery deadline | Signed specialty deliveries appear in `namedDeadlines` with `settle_specialty_contract` as enabling tool (prior F25-01 resolved) | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:577-593`) | source-verified | Pass |
| Deadline durability | Deadlines are rebuilt each observation from persisted contract rows, so they survive ticks and year rollover | `observe-alerts.ts#namedDeadlines`; `src/farmbench/engine/observe-views.ts:4468` | source-verified | Pass |
| Delivery miss | Market-system applies delivery-window misses to specialty deliveries | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | source-verified | Pass |
| NAV/scoring | Settlement cash and remaining inventory feed NAV; terminal score uses the same scoring fold | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | source-verified | Pass |
| Invariants | Signed-contract records and lot identity are validated at every tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** Source shows the premium is posted and every cost has a ledger path, but no fixed-seed 365-day run was executed. Neither the reference farm nor one seed establishes this persona's profitability.
