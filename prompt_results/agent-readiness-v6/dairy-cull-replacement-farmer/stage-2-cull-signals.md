# Stage 2 — Cull signals

**Gate verdict: Fully functional** (source-verified). Cull class, condition value, lateness and dry-off are all derived from persisted herd state; caller price labels are ignored. One advisory-only quote tool (`get_cull_quote`) accepts caller class/timing and is reported as Low finding F5.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Cull class derived from state, never caller | source-verified | `engine/livestock-cohorts.ts#cullClassForHerd` (line 1511); comment line 1509 "No caller assertion can upgrade an animal to prime" |
| Cull value = weight × price × condition factor `0.6+(cond-1)/4*0.4` | source-verified | `engine/livestock-breeding.ts#cullValueCents` (line 87, factor line 105) |
| Default weight/price tables exist and are used when unweighed | source-verified | `DEFAULT_CULL_WEIGHT_KG` (line 113), `DEFAULT_CULL_PRICE_CENTS_PER_KG` (line 128), `defaultCullPriceCentsPerHead` (line 145) |
| Lateness monotonically discounts price, capped 50% | source-verified | `engine/livestock-ration.ts#cullPriceCurve` (line 1451; `late*0.05` cap line 1477-1479) |
| Settlement quote uses state-derived class; caller prices ignored | source-verified | `tools/livestock/registry-livestock.ts#cullQuoteForHerd` (line 2587): `cullClassForHerd(herd)` line 2599, `procedureAdjustedSaleCents` line 2617 |
| Dry-off timing state-derived | source-verified | `engine/dairy-operations.ts#shouldDryOff` (line 1109), called by `livestock-breeding.ts:273` and `tools/livestock/registry-livestock-husbandry.ts:133` |
| `cull_livestock` ignores caller price keys | source-verified | `tools/registry/animal-care.ts#cull_livestock` caller price args listed into `ignoredCullPriceArgs` (lines 1057-1066), pays `defaultCullPriceCentsPerHead × head × transport.payoutMultiplier` (1068-1086) |
| `get_cull_quote` accepts caller `cullClass`/`monthsLate` and defaults unknown class to `prime` | source-verified (advisory only) | `tools/registry/quotes.ts#get_cull_quote` (line 427; caller class line 463, monthsLate line 467); `cullPriceCurve` defaults unknown class to `prime` (`livestock-ration.ts:1461-1468`) |

## Complete trace

- **Public tools / schema.** `get_cull_quote` (read-only, phase `*`, markets domain, `schemaWithExtraArgs('get_cull_quote','markets',{avgWeightKg})`); `cull_livestock` (livestock domain, phase M/A/E, generated schema — `headCount`/`herd_id`/`animal_id` in fallback keys); `manage_livestock action:sell` (order 81).
- **Registration / availability.** `cull_livestock`: `available: state.livestock.length>0`, `prerequisite:'livestock'` (`animal-care.ts:984-985`). `get_cull_quote`: registered in `quotes.ts`, phase `*`, `readOnly:true`.
- **Handler / engine mutation.** `cullQuoteForHerd` computes listed price (`liveSaleListedPriceCentsPerHead`, line 2531), state class, curve, catalog spent-hen floor; `cull_livestock` removes head through `removeHead` + `livestockSaleGate` and posts `recordSale`.
- **Scheduler / Night caller.** Cull timing is decision-time only; the state it reads (health, condition, days-open, SCC) is advanced by `advanceHerdForTick` Night.
- **Persisted state / invariants.** Genetics records stamped `status:'culled'` under prefix `${herdId}-C${year}-${day}-` (`animal-care.ts:1099-1110`); movement `kind:'sale'` note `'economic cull'` (1087-1093); value removal via `engine/livestock-value.ts#removeHeadAndValue`.
- **Observation / alert.** `SalesCullObservation` publishes class/monthsLate/read quote; `cull_livestock` publishes advisory `cullClass` and a `cullWarning` for a productive dairy cow (lines 1130-1140). `get_cull_quote` returns `enablingTool:'cull_livestock'` (quotes.ts:477).
- **Ledger / NAV.** `recordSale` books cash/livestock write-off; `procedureAdjustedSaleCents` is the shared procedure multiplier at every sale outlet (`livestock-sale-gate.ts:145`).
- **Exact source symbols.** `cullQuoteForHerd`, `cullClassForHerd`, `cullValueCents`, `cullPriceCurve`, `shouldDryOff`, `get_cull_quote`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ✓ (except F5 advisory premium upgrade), Settled ✓, Repeatable ✓.

**Open finding:** F5 (Low) — advisory `get_cull_quote` can upgrade a non-prime animal by caller label; see `findings-and-fixes.md`. Note also the documented intentional difference: `cull_livestock` settles at base cull value + transport (no cull-class curve), whereas `manage_livestock action:sell` and processor/auction use `cullQuoteForHerd`/class curves — source-verified and not a defect.
