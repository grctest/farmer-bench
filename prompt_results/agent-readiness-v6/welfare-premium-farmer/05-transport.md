# Stage 5 — Transport (careful hauling vs quick exits)

**Stage verdict: fully functional (technical support), source-verified.** Caller transport values are honored on the live-sale, auction and processor outlets and deliberately ignored on `cull_livestock`. Shrink, mortality, price effect and a buyer-visible welfare violation all derive from one state-owned `transportWelfare` model. No runtime probe was performed.

## Evidence matrix

| Requirement | Evidence (exact source) | Class |
|---|---|---|
| Public tools / actions | `manage_livestock action=sell` (`tools/livestock/livestock.ts` order 81, `M/A/E`), `manage_livestock action=auction` and `action=processor_delivery` (`tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` lines 189, 285, 512), `cull_livestock` (`tools/registry/animal-care.ts` order 92, `M/A/E`, `available: livestock.length>0`, `prerequisite:'livestock'`), `send_to_processing` (`tools/registry/markets.ts#marketsToolEntries` order 73, `M/A/E`). | source-verified |
| Handler | `registry-livestock.ts#sellLivestock` (transport block lines 2876–2929); `registry-livestock-depth.ts#manageLivestockDepth` auction lines 347–370; `animal-care.ts#cull_livestock.invoke` lines 1041–1052; `markets.ts#send_to_processing.invoke` lines 1778–1825. | source-verified |
| Engine mutation | `livestock-welfare.ts#transportWelfare` (328), `#recordWelfareViolation` (294); `livestock-processing.ts#processorTransportSettlement` (1120), `#processorDeliveryAcceptance` (966), `#auctionSale`; `livestock-value.ts#removeHeadAndValue`. | source-verified |
| Scheduler / Night caller | `send_to_processing` books a `kind:'processing'` scheduled receivable; `market-system.ts#settleDueProcessing` (1124, called at line 550) cashes it at Night with a balanced `cash`/`receivables` posting. | source-verified |
| Persisted state & invariants | `herd.head`, `herd.individuals[]`, `herd.movements[]`, welfare violations via `recordViolation`, `state.scheduled[]`, `extendedSystems.processorSlotLedger`, `processorDeliveryUsage`; ledger journal; `invariants.ts` cash/ledger parity. | source-verified |
| Observation / alert | Result data publishes `transportCondition`, `transportHours`, `transportScore`, `transportShrinkPct`, `transportMortalityHead`, `welfareDelta`, `welfareViolation` (`animal-care.ts` lines 1141–1147); processor path publishes `transportCondition/Score/effectiveHead/payoutMultiplier` (markets.ts lines 2007–2010). | source-verified |
| Ledger / NAV | `sellLivestock` posts `livestockSaleBookValueEntries` with proceeds to `cash` and a mortality write-off (lines 2956–2972); `send_to_processing` posts proceeds to `receivables` (lines 1902–1913). | source-verified |

## Complete trace

**One transport model.** `transportWelfare({condition, hours, head, welfareScore})` (livestock-welfare.ts line 328) uses `baseScore` 100 careful / 75 standard / 40 poor, a `journeyPenalty` of `2.5 * max(0, hours-4)`, issues for long journeys, `shrinkPct = clamp((100-transportScore)*0.12 + max(0,hours-8)*0.4)`, tiered `mortalityPct`, `conditionMultiplier` 1.02/1/0.9, and a `payoutMultiplier` folding condition × shrink × mortality (lines 334–373). `violation = transportScore < 30 || (poor && hours > 8)`; violations call `recordWelfareViolation(state, herdId)`. **Source-verified:** buyer-visible welfare finding and payout use the same score.

**Outlet comparison (source-verified).**

| Outlet | `transport`/`transportCondition` | `transportHours`/`hours` | Effect |
|---|---|---|---|
| `manage_livestock action=sell` | honored (`stringArgAny`, validated careful/standard/poor, lines 2876–2891) | honored (`numberArg`, default 4, lines 2892–2903) | `payoutMultiplier` applied to commission-net revenue; `mortalityHead` removed as a `death` movement with write-off; violation posts a welfare violation (lines 2904–2972) |
| `manage_livestock action=auction` | honored (depth.ts lines 347–359) | honored (lines 360–364) | `transport.payoutMultiplier` passed into `auctionSale` (line 431); caller `bidSpreadFraction`/`reserve`/`commission`/`shrink` echoed as ignored (lines 396–402) |
| `send_to_processing` | honored (`transportCondition`/`transport` alias, validated, lines 1778–1793) | honored (default 4, lines 1794–1805) | routed through `processorTransportSettlement`, which also enforces the welfare floor on journey score; rejected load returns zero head/payout (lines 1806–1825) |
| `cull_livestock` | **ignored** — always `condition:'standard', hours:4` (animal-care.ts lines 1041–1052) | **ignored** | `transport.payoutMultiplier` applied to the state-derived cull price (line 1084); caller keys returned in `ignoredArgs` (line 1126); a `standard`/4h transport can never earn the careful +2% or incur a poor-haul violation here |

**Processor floor parity.** `processorTransportSettlement` (livestock-processing.ts line 1120) requires both `welfareScore >= DELIVERY_WELFARE_FLOOR` and `transport.transportScore >= DELIVERY_WELFARE_FLOOR` (lines 1133–1135), with `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD = 50` (line 481). Its `payoutMultiplier = welfarePremiumMultiplier(welfareScore) * transport.payoutMultiplier` (lines 1138–1143) — the welfare premium is applied **once**, and only after acceptance. Live/cull/auction outlets can settle a below-50 herd at a discount without this floor (`welfarePremiumMultiplier` returns 0.9–1.0 below 50), as documented in `lat.md/livestock-systems.md#Movement, processing, and reportables`.

**Mortality and shrink.** Live sale caps `mortalityHead` at remaining herd head (lines 2910–2913) and explicitly avoids a second shrink subtraction (`shrinkCents = 0`, line 2917) because shrink is already in `payoutMultiplier`. Processor delivery uses `effectiveHead = head - transport.mortalityHead` (livestock-processing.ts line 1148–1150). Auction passes `shrinkPct` to `auctionSale` as the single shrink authority.

## Stage findings

- No transport defect found. The deliberate "cull ignores caller transport" behavior is consistent with the design and is published in `ignoredArgs`, so it is honest rather than a silent ignore.
- WP-10 (Medium): `auction` and `processor_delivery` are live depth-layer verbs of `manage_livestock` but are absent from the advertised action list; a schema-driven agent following the description can reach a premium live-sale ring only through `send_to_processing`/`sell` unless it guesses `auction`. See `findings-and-fixes.md`.
