# Stage 10 — Byproducts: manure, calf, cull cow

**Stage verdict: Fully functional (technical).** Manure accrues as a persisted herd stock with N/P/K credit, setback/nutrient-plan checks, and non-negative invariants; calves are real inventory/genetics animals with a colostrum-dependent health path. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| 25 kg manure/day/head accrues in tick | catalog + tick | `animals.json:123`; `src/farmbench/engine/livestock-tick.ts:1087` | source-verified |
| Manure persisted as herd stock with nutrients; setback checks and N/P/K credit | `apply_manure` | `src/farmbench/tools/registry/manure.ts:176,200-220,476-570,647-653` | source-verified |
| Crop side receives credited nutrients exactly once | manure application records | `manure.ts:555-582`; `src/farmbench/engine/state/manure-invariants.ts:50-...` | source-verified |
| Calf is real inventory animal (`newbornHead`) with genetics row and value | calving path | `livestock-tick.ts:1157-1163`; `registry-livestock-husbandry.ts:1448-1490` | source-verified |
| Colostrum within 2-day window affects health/mortality | `COLOSTRUM_WINDOW_DAYS`, `giveColostrum`, `colostrumMortalityInputs` | `src/farmbench/engine/livestock-nutrition.ts:27,323-362,403` | source-verified |
| `assertStateInvariants` rejects negative/duplicate manure and calf stock | invariant hub + livestock invariants | `invariants.ts:811`; `src/farmbench/engine/state/invariants-livestock.ts:262-273` | source-verified |
| Dead-stock disposal compounding priced at Night | `disposalCompoundingNight` | `lat.md/finance-night.md:9-11`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` | historical/committed-artifact |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `apply_manure {herdId,manureKg,fieldId,applicationMethod,permanentVegetatedBufferFt,waterClass,groundFrozen,...}`; `manage_livestock action:colostrum`, `action:parturition {assist}`; `husbandry_task dispose`. Aliases: `manure_kg`, `herd_id`, `field_id`, `water_class`. | `manure.ts:647-653`; `registry-types.ts:206-269`; `animal-care.ts:219-226` |
| Registration / availability predicate | `apply_manure` registered in `manureToolEntries` (`tool-plumbing.md:41`); livestock actions require a herd. | `src/farmbench/tools/registry/manure.ts`; `livestock.ts:18` |
| Handler | `applyManure` checks available `herd.manureKg`, computes N/P/K, checks setbacks/nutrient plan, applies to field soil and records an application row; calving handler banks colostrum reserve and adds newborn head/genetics. | `manure.ts:200-220,476-570`; `registry-livestock-husbandry.ts:1379-1490` |
| Engine mutation | `herd.manureKg` decremented; `state.compliance.manureApplicationRecords`/`manureManagementPlan`; field soil N/P/K; `herd.newbornHead`, `herd.colostrum`, genetics rows. | `manure.ts:555-582`; `livestock-tick.ts:1157-1163` |
| Scheduler / Night caller | Manure kilograms accrue every tick (`manureKgPerHead/4`); compliance/MMP deadlines swept Nightly; disposal compounding at Night. | `livestock-tick.ts:1087`; `lat.md/compliance-trade.md:9-11`; `finance-night.md:9-11` |
| Persisted state + invariants | `manureKg`, `productUnits` non-negative; application `manureKg>0`, bounded by stock; genetics ids unique/capped. | `invariants-livestock.ts:265-273`; `manure-invariants.ts:50-...`; `invariants.ts:811` |
| Observation / alert | Manure status, setback warnings, nutrient plan coverage in tool data and observation; colostrum status with windowOpen in `get_herd_status`/colostrum action. | `manure.ts:568-582`; `registry-livestock-followups.ts:817-841` |
| Ledger / NAV settlement | Manure application is a field-soil value transfer (no mint); calf value rides herd head and weaned-head premium in NAV; disposal costs posted. | `scoring.ts:473-488`; `animal-care.ts#husbandry_task dispose` |
| Exact source symbols | `applyManure`, `manureSetbackCheck`, `giveColostrum`, `colostrumStatus`, `colostrumMortalityInputs`, `assertLivestock`, `assertManure` | as cited above |
| Evidence class | `source-verified`; Night disposal note is `committed-artifact` | — |

## Gate notes

- **Exposed/Reachable/Executed/Effective/Observable/Settled PASS**: stock, nutrient credit, setbacks and invariants live.
- **Repeatable/economical PASS (technical)**: repeat applications respect stock; no dairy-specific manure-credit economics measured (DC-13).

Runtime behaviour was **not re-probed**.
