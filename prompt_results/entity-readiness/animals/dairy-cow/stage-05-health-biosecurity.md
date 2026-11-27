# Stage 5 — Health and biosecurity (mastitis, SCC, withdrawal, HPAI)

**Stage verdict: Partially functional (technical).** Mastitis rolling, SCC uplift/decay, withdrawal clocks, quarantine/standstill sale blocks and the unified milking gate are live. A positive antibiotic screen is never set, and the dairy 14-day HPAI milk hold is an unwired constant. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| Mastitis hazard 0.004/day (2x) / 0.008/day (3x) from persisted `milkingsPerDay` | night tick draw | `src/farmbench/engine/livestock-tick.ts:674,689-704`; `registry-livestock-husbandry.ts:905-935` | source-verified |
| SCC uplift +300 per new case; nightly decay; reset at calving | `mastitisSccUplift` + tick | `src/farmbench/engine/dairy-operations.ts:449-460`; `livestock-tick.ts:676-704` | source-verified |
| Unchecked severe mastitis (≥4 cases) adds nightly mortality | tick | `livestock-tick.ts:788-791` | source-verified |
| Withdrawal bands 18–28 d injectable, 5–7 d feed, 72–96 h milk | calibrated constants | `src/farmbench/engine/calibrated-livestock.ts:399-425` | source-verified |
| `recordTreatment` / `withdrawalTicksRemaining` gate sale | health module + sale gate | `src/farmbench/engine/livestock-health.ts:33-71,83-131`; `src/farmbench/engine/livestock-sale-gate.ts:292-310` | source-verified |
| Positive antibiotic screen rejects milk — **parameter never set by live callers** | helpers only | `dairy-operations.ts:545-588`; `calibrated-livestock.ts:191-206` (DC-03) | source-verified |
| `saleBlockedReason` name absent; live equivalent `milkAndBlock.blockReason` OK/WITHDRAWAL/TEMPERATURE/SCC | milking gate | `dairy-operations.ts:32-38,392-446` (DC-08) | source-verified |
| HPAI dairy 14-day milk hold constant unwired; generic 14-day infection quarantine and 30-day reportable standstill live | calibrated + disease + reportable | `calibrated-livestock.ts:388-393`; `src/farmbench/engine/livestock-disease.ts:200-206`; `src/farmbench/engine/livestock-reportable.ts:17-48`; `registry-livestock-followups.ts:366-435` (DC-04) | source-verified |
| Quarantine/withdrawal/temperature/SCC block both collect and sell | unified gates | `registry-livestock.ts:787-882`; `registry-livestock-sales.ts:542-609,214-255` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:treat {product,doseMlPerHead,route,withdrawalTicks}`, `action:report_disease {pathogen,standstillDays,severity}`, `action:standstill_status`, `action:depopulate`, `action:colostrum`, `action:set_milking {timesPerDay:2\|3}`; `husbandry_task vet\|vaccinate`. Aliases: `withdrawal_ticks`, `dose_ml_per_head`, `standstill_days`. | `livestock.ts:16-18`; `registry-types.ts:232,240,230`; `animal-care.ts:219-226` |
| Registration / availability predicate | `manage_livestock` requires a herd; `husbandry_task` requires a herd. Single registrations, M/A/E. | `livestock.ts:18`; `animal-care.ts:223` |
| Handler | `treatLivestock` derives precision from state, floors withdrawal via `precision.withdrawalTicks`, calls `recordTreatment`; `reportDiseaseFollowup` calls `orderStandstill` and records a chain audit; `set_milking` persists 2/3. | `registry-livestock-husbandry.ts:971-1130,905-935`; `registry-livestock-followups.ts:366-435` |
| Engine mutation | `herd.treatments[]`, `herd.disease{pathogen,severity,daysRemaining,quarantined}`, `herd.movements` standstill, `herd.scc/mastitis`, notices. | `livestock-health.ts:33-64`; `livestock-disease.ts:200-206`; `livestock-tick.ts:681-704` |
| Scheduler / Night caller | Mastitis/SCC/decay at Night; `advanceHerdDisease` at Night from persisted density; quarantine days decrement; `saleGateForHerd` evaluates current tick. | `livestock-tick.ts:681-706,752-...`; `livestock-health.ts:64-71` |
| Persisted state + invariants | Treatment/clocks and disease seams validated; notices deduplicated; health 0..100. | `invariants-livestock.ts:274-279`; `invariants-extra.ts`; `core/ids.ts#uniqueNoticeId` |
| Observation / alert | `get_herd_status` publishes `scc`, `mastitis`, `tankTempC`, care/vet due reasons; infection/standstill notices carry enabling tools. | `foundation.ts:374-378`; `livestock-sale-gate.ts:65-79` |
| Ledger / NAV settlement | Treatment/vet costs posted; blocked milk dumps inventory (no receivable); quarantined herd cannot sell; health delta lowers NAV. | `registry-livestock-husbandry.ts:1061-1130`; `registry-livestock-sales.ts:588-607`; `scoring.ts:387-394` |
| Exact source symbols | `advanceHerdDisease`, `mastitisSccUplift`, `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `saleGateForHerd`, `milkAndBlock`, `livestockSaleGate`, `herdQuarantined`, `orderStandstill` | as cited above |
| Evidence class | `source-verified`; calibrated bands are catalog-derived (`source-verified`) | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: treatment and reporting tools are reachable and mutate state.
- **Effective PARTIAL**: withdrawal/quarantine/SCC/temperature real; antibiotic screen and dairy HPAI hold dead (DC-03/DC-04).
- **Observable/recoverable PASS**: specific codes (`WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `QUARANTINE_BLOCK`) name enabling tools; recovery via time, vet or cool-down.
- **Settled/durable PASS**: clocks persist; blocked sales post nothing.
- **Repeatable/economical PARTIAL**: repeat cycles work; no dairy-specific health-cost economics measured.

Runtime behaviour was **not re-probed**.
