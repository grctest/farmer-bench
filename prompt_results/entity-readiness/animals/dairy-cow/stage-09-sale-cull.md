# Stage 9 — When to sell or cull; price by grade

**Stage verdict: Fully functional (technical).** Every live outlet funnels through the authoritative sale gate; cull prices are engine-derived, transport welfare applies, and caller prices/grades cannot override. Economic profitability remains separately unverified. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| `cullClassForHerd` classifies cows (advisory in status, not a cull gate) | cull assessment | `src/farmbench/engine/livestock-cohorts.ts:1256`; `src/farmbench/engine/observe-views.ts:577`; `registry-livestock.ts:1337` (DC-10) | source-verified |
| `livestockSaleGate` applies standstill/quarantine/withdrawal/certificate on every live outlet | authoritative gate | `src/farmbench/engine/livestock-sale-gate.ts:236-338` | source-verified |
| Product sale gate also calls authoritative gate | `livestockProductGateBlock` | `registry-livestock-sales.ts:214-255` | source-verified |
| Caller cull prices ignored; `defaultCullPriceCentsPerHead` state-derived | `cull_livestock` | `src/farmbench/tools/registry/animal-care.ts:689-711` | source-verified |
| Beef-calf/cull-cow prices distinct from milk via separate products | product catalog + mapping | `animals.json:119`; `registry-livestock-sales.ts:99-125` | source-verified (catalog) |
| `transportWelfare` applied to cull hauling with payout multiplier/violation | cull + processing handlers | `animal-care.ts:676-687,719-721`; `src/farmbench/engine/livestock-welfare.ts:306`; `livestock-processing.ts:690` | source-verified |
| Sale blocked states recorded; no receivable for blocked sale | gate branches | `livestock-sale-gate.ts:271-322`; `registry-livestock-sales.ts:588-607` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `sell_product {product:'milk'\|'beef-calf'\|'cull-cow', quantity, channel, pickupDay, schedulePickup}` (price args rejected); `cull_livestock {herdId,headCount,animalIds,reason}` (price args ignored); `send_to_processing {herdId,product,pickupDay}`; `manage_livestock_depth action:auction`. | `registry-livestock-sales.ts:282-295`; `animal-care.ts:629-764`; `registry-livestock-depth.ts:237-...` |
| Registration / availability predicate | `sell_product`, `send_to_processing`, `manage_livestock_depth` require livestock domain; `cull_livestock` requires a herd; all single registrations, M/A/E. | `registry.ts:485-516`; `animal-care.ts:633-634` |
| Handler | `sellLivestockProduct` resolves catalog product, maps species, runs `livestockProductGateBlock`, residue/lot gates, milk component pricing, settles inventory + ledger; `cull_livestock` runs `liveHeadSaleGateBlock`, computes state-derived price × transport payout, removes head, records movement/genetics, posts sale. | `registry-livestock-sales.ts:258-...`; `animal-care.ts:637-764` |
| Engine mutation | `herd.head` reduced; `genetics` rows marked `culled`; `herd.movements` sale record; inventory lot decremented; `finance.cashCents`/receivables updated. | `animal-care.ts:688-747`; `registry-livestock-sales.ts:804-...` |
| Scheduler / Night caller | Sales/culls are synchronous tool actions; Night processing/standstill/withdrawal clocks advance through livestock and finance Night passes. | `livestock.ts:510`; `finance-night.md:7-34` |
| Persisted state + invariants | Ledger balanced; cash = ledger cash; sale quantities safe integers; ids unique; no negative head. | `invariants.ts:11,910-915`; `ledger.ts` |
| Observation / alert | `get_herd_status` publishes cull assessment/deadstock/withdrawal; sale-gate result carries `enablingTool`, `daysRemaining`, `withdrawalTicksRemaining`, `blockedIds`. | `livestock-sale-gate.ts:145-170,266-322`; `observe-views.ts:577` |
| Ledger / NAV settlement | Sale posts once to `livestock_sales`/receivables/cash; cull payout state-derived; herd NAV drops with head; genetic premium derives from catalog (advisory). | `animal-care.ts:743-747`; `scoring.ts:387-394` |
| Exact source symbols | `livestockSaleGate`, `lotFoodSafetyBlock`, `livestockResidueTest`, `cullClassForHerd`, `defaultCullPriceCentsPerHead`, `transportWelfare`, `processorDeliveryAcceptance`, `sellLivestockProduct` | as cited above |
| Evidence class | `source-verified`; product prices from catalog are `source-verified` catalog data | — |

## Gate notes

- **Exposed/Reachable/Executed/Effective PASS**: one authoritative gate; no buyer override; transport welfare real.
- **Observable/recoverable PASS**: specific codes with enabling tools; recovery via certificate/vet/time.
- **Settled/durable PASS**: single posting, ledger balanced, invariants hold.
- **Repeatable/economical**: technical repeatability PASS; economic viability **Not verifiable** for dairy (DC-13).

Runtime behaviour was **not re-probed**.
