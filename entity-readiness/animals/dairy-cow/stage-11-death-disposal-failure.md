# Stage 11 — Death, disposal and disease failure

**Stage verdict: Partially functional (technical).** Mortality, dead-stock disposal costs, quarantine/withdrawal sale blocks and rollback are live. The antibiotic-screen and dairy HPAI hold gaps from DC-03/DC-04 leave two advertised failure modes dead. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| Mastitis surge (≥4 cases) adds nightly mortality; thermal/disease/shortfall mortality in tick | mortality authorities | `src/farmbench/engine/livestock-tick.ts:788-791,1011-1031` | source-verified |
| Disposal has real cost and compounding at Night | `husbandry_task dispose`, `disposalCompoundingNight` | `src/farmbench/engine/care.ts:111-116`; `lat.md/finance-night.md:9-11` | source-verified / committed-artifact |
| Dead stock is not saleable; gate code `DEADSTOCK_NOT_SALEABLE` | sale gate | `src/farmbench/engine/livestock-sale-gate.ts:47,74-75`; `src/farmbench/tools/registry/animal-care.ts:78-84` | source-verified |
| Withdrawn/heat-blocked/quarantined cow cannot become receivable | unified gates | `livestock-sale-gate.ts:266-322`; `registry-livestock-sales.ts:588-607,765-771` | source-verified |
| HPAI isolation + 14-day milk hold unwired; generic 14-day quarantine blocks all sales | calibrated + disease | `calibrated-livestock.ts:388-393`; `livestock-disease.ts:200-206` (DC-04) | source-verified |
| Full tank dump is durable/observable, not silent recovery | tick + notice + sale | `dairy-operations.ts:306-325`; `livestock-tick.ts:1153`; `registry-livestock-sales.ts:765-771` | source-verified |
| Rollback on blocked sale/milk shipment | gate/handler returns unchanged state | `registry-livestock.ts:845-882`; `livestock-sale-gate.ts:271-322` | source-verified |
| Positive antibiotic screen failure mode dead | DC-03 | `dairy-operations.ts:545-588` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `husbandry_task {task:'dispose',herdId,disposalMethod}`; `manage_livestock action:depopulate {reason}`, `action:report_disease`, `action:standstill_status`; `manage_dairy action:cool_tank`; `sell_product`/`cull_livestock` attempted after a block. | `animal-care.ts:219-226,340-...`; `livestock.ts:16-18`; `registry-livestock-followups.ts:453-...` |
| Registration / availability predicate | `husbandry_task`/`manage_livestock` require a herd; `cull_livestock` requires a herd; sale tools require livestock domain. | `livestock.ts:18`; `animal-care.ts:223,633`; `registry.ts:485-517` |
| Handler | Disposal charges `CARE_TASK_SPECS.dispose.costCents` (2500) plus late-compounding fine; `depopulateFollowup` applies `depopulationPlan`/indemnity; attempted sale returns gate code with unchanged state. | `care.ts:111-116`; `animal-care.ts:340-485`; `registry-livestock-followups.ts:453-...` |
| Engine mutation | `herd.head` reduced by mortality/disposal; dead-stock clock stamped; notices with unique ids; no inventory/receivable on blocked sale. | `livestock-tick.ts:1011-1031,1157-1163`; `animal-care.ts:340-485` |
| Scheduler / Night caller | Mortality and mastitis surge at Night; disposal compounding in finance Night pass; standstill/quarantine clocks decrement in livestock tick. | `livestock.ts:510`; `finance-night.md:9-11` |
| Persisted state + invariants | `head≥0`, reserves/product/manure non-negative, ledger balanced, cash=s ledger cash; notices deduped. | `invariants.ts:11,811`; `invariants-livestock.ts:262-279` |
| Observation / alert | `DRY_OFF`, `HERD_INFECTION`, `STANDSTILL_ORDER`, `COOLER_FAILURE`/`WARM_TANK` notices with enabling tools; status exposes `scc/mastitis/tankTempC`. | `livestock-tick.ts:647-724,761-...`; `foundation.ts:374-378` |
| Ledger / NAV settlement | Disposal/vet fees posted; blocked sale posts nothing; herd head loss moves NAV through `herdConditionCents` and `livestock` bucket. | `scoring.ts:387-394,469-488`; `care.ts:441-446` |
| Exact source symbols | `mortalityCheck`, `settleMortality`, `disposalClock`, `disposalCompoundCharge`, `livestockSaleGate`, `depopulateFollowup`, `tankDumpNotice`, `milkAndBlock` | as cited above |
| Evidence class | `source-verified`; Night disposal note `committed-artifact` | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: disposal/mortality paths are live.
- **Effective PARTIAL**: dead/withdrawn/heat-blocked sales blocked; screen and HPAI-hold failure modes dead (DC-03/DC-04).
- **Observable/recoverable PASS**: specific notices/deadlines; recovery via time, vet, cool-down or depopulate.
- **Settled/durable PASS**: no cash/inventory mint on blocked events; ledger/invariants hold.
- **Repeatable/economical PARTIAL**: guard paths fail safely by source inspection; no dairy-specific failure-cost economics measured.

Runtime behaviour was **not re-probed**; no dispatcher rollback probe was authorized.
