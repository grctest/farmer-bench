# Stage 9 - When to sell or cull, and price by quality

**Status: Fully functional at source level (source-verified).** Cull class, auction
and processor prices are state-derived; caller price/class can only make the outcome
worse, never better; withdrawal, quarantine and deadstock gates run before head or
cash move.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Cull class from persisted condition/health/disease/age/lameness | `sell`, `cull_livestock`, `manage_processor_queue` | `livestock-cohorts.ts#cullClassForHerd`: sheep `lame_ewe` when aged(2190) or BCS<=2 or health<75 or disease or lameness>=2; else `prime` | herd fields | cull advice | price curve | source-verified |
| Cull discount by class | sale | `registry-livestock.ts#CULL_CLASS_DISCOUNT` (`lame_ewe 0.55`, `prime 1`) | n/a | quote | proceeds | source-verified |
| Caller cannot upgrade class/months-late/price | `sell` | `sellLivestock`: caller class accepted only if more discounted; price args echoed as ignored; `cullQuoteForHerd` is the quote authority | n/a | `ignoredPriceArgs` | engine price | source-verified |
| Lamb reaches market near 55 kg | growth/readiness | `livestock-growth.ts#SPECIES_GROWTH_CURVES.sheep` (market 55 kg, 150 d); `weightAtAgeKg` | `avgWeightKg` | cohort/status | sale value | source-verified |
| Early sale forfeits value, late sale wastes feed | sale | live value from recorded weight (`liveSaleListedPriceCentsPerHead`); `applyLateSaleDiscountCents` for processors | weight, movements | receipt | revenue | source-verified |
| No outlet bypasses the gate (incl. withdrawal) | all live outlets | `livestockSaleGate` in `registry-livestock.ts`, `registry-livestock-depth.ts`, `registry-livestock-sales.ts`; `liveHeadSaleGateBlock` | gate result | refusal | none | source-verified |
| Auction price from standing/grade/welfare | auction | `registry-livestock-depth.ts#auctionBookValueCentsPerHead`, `#AUCTION_RESERVE_FRACTION`, `auctionFeeSchedule`, `auctionLadder` | n/a | quote | proceeds | source-verified |

## Trace

A cull decision starts from `cullClassForHerd`, which reads persisted age,
condition, health, disease and an optional lameness score. The live cull outlet
(`sell`) recomputes that quote itself and only accepts a caller class that is *more*
discounted. Auction and processor outlets derive bids from herd weight, condition,
welfare and buyer standing; commission, yardage, shrink and reserve are
engine-owned and caller values are echoed as ignored. Every outlet calls the unified
sale gate first, so a withdrawn, quarantined, standstill, clinically sick or
deadstock flock cannot be sold through a different door. In the processor path the
sheep carcass grade is state-derived.

## Findings

No new live-path finding in this stage beyond SHP-02 (withdrawal visibility on
product lots) and SHP-03 (tick off-by-one), both filed in stage 3. The 2,190-day
lifespan is a cull recommendation, not a death clock (see stage 11, SHP-22).
