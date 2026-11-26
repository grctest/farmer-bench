# Stage 3 — Feed and nutrition: best and worst practice

**Stage verdict: Partially functional.** Feed cost is charged exactly once at stocking and reconciles with the ledger, but there is no feed *action*, no ration state, no over/underfeeding and no feed-to-weight causality beyond a binary health gate.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Partial | No `feed_fish`/ration tool; `stock_fish_pond` description mentions feed but the handler only charges it | `crop-animal-expansion.ts:397-425`; `animal-enterprises.ts:525-537` |
| Reachable | Pass (cost) / Fail (ration) | Feed is unavoidable at stocking (`fingerlings*(200+100)`); no caller can choose a ration | `animal-enterprises.ts:514-526` |
| Executed | Pass for cash; Fail for biology | Ledger posts `livestock` debit / `cash` credit; growth is a day counter, not a feed response | `:534-537`, `:379-382` |
| Effective | Fail | `growthDays` increments by 1 only when `healthPct>=50` and caps at `FISH_GROWTH_DAYS=120`; no feed quantity/quality input reaches weight | `:379-382`, `:607-612` |
| Observable & recoverable | Partial | Status publishes `feedCentsPerFingerling` and `daysRemaining`, but no ration, no over/underfeed alert | `crop-animal-expansion.ts:556-565`; `fishPondStatus:254-272` |
| Settled & durable | Pass (cash) | One-time charge reconciles to cash and the `livestock` ledger account; harvest valueCents is derived from catalog price × grade × weight | `:525-537`, `:615-619` |
| Repeatable & economical | Fail | Feed is never re-charged or adjustable; economic margin is negative from source arithmetic (FP-01) | `:525-526`, `:607-612` |

## Full trace

- **Public tool / exact schema.** `stock_fish_pond` generated schema keys `["action","fingerlings","pondId"]` + common keys; `manage_fish_pond` keys `["action","pondId"]`; no feed-rate field in either. `input-schema-fallbacks.json`; `crop-animal-expansion.ts:394-426,570-594`.
- **Registration / availability predicate.** Single entries orders 150 and 152.6; domain `livestock`, phase `M/A/E`; no state predicate; provider-visible. `registry.ts:380-441,498-522`.
- **Handler.** `crop-animal-expansion.ts:402-409` → `animal-enterprises.ts#stockFishPond:501-568`. `manage_fish_pond` → `#careForFishPond:680`.
- **Engine mutation.** Stocking validates safe-integer `fingerlings>=1`, per-acre cap `floor(acres*500)`, cash ≥ `fingerlings*(FINGERLING_COST_CENTS+FISH_FEED_CENTS_PER_FINGERLING)` = 300¢/fingerling (`:514-533`), posts ledger (`:534-537`), stamps `growthDays:0, healthPct:100, survivalPct:100` (`:539-549`). Night increments `growthDays` only when health ≥ 50 (`:379-382`). Harvest computes `quantityLb = round(surviving * 1.5 * growthFactor)` (`:607-612`). Care bumps health by 10 (`:692`) without any feed-state change.
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124`; growth cap and mortality run there, not in a feed work order. Care creates no work order and binds no capacity (stage 7).
- **Persisted state + invariants.** `FishPondState` carries no ration/feed-quality field (`animal-enterprises.ts:148-163`); feed exists only as part of the stocking ledger amount. `assertExpansionState` checks fingerlings are a non-negative safe integer (`invariants-extra.ts:168-175`), not feed.
- **Observation / alert.** `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` notices (`animal-enterprises.ts:392-405`); no overfeed/underfeed alert exists. Status economics publishes `feedCentsPerFingerling` and `growthDays`.
- **Ledger / NAV settlement.** Feed cost posts once to `livestock` debit and `cash` credit at stocking (`:534-537`); it is not re-posted at feeding or care. At harvest, `valueCents` uses `fishProvisionalPrice().centsPerLb` × grade multiplier (`animal-enterprises.ts:615-619`), so feed has no separate price transmission.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#stockFishPond:501-568`, `#advanceAquacultureNight:357-390`, `#harvestFishPond:605-619`, constants `:28-33`; `crop-animal-expansion.ts:397-425`. `committed-artifact`: `lat.md/livestock-systems.md#Routine procedures` advertises the aquaculture cycle but no ration seam; `catalog/provisional.ts:836-844` fixes fish price at 180¢/lb. `runtime-probed: none`.

## Source arithmetic (FP-01, decisive)

Per fingerling at stocking: cost = `FINGERLING_COST_CENTS (200) + FISH_FEED_CENTS_PER_FINGERLING (100) = 300¢` (`animal-enterprises.ts:29-30,525-526`). Maximum harvest weight per originally stocked fingerling = `FISH_LB_PER_FINGERLING (1.5) × survival ≤ 1.5 lb` (`:32,607-612`). Maximum payable at sale: `settledLotPriceCents` returns `min(lot value/unit, gradeAdjustedMarketPrice)` (`market-sale-paths.ts:153-173`), and with grade `US No. 1` (hardcoded in `sellFish`, `:772`) the market quote is 180¢/lb (`GRADE_DISCOUNTS['US No. 1']=0`, `market-sale-paths.ts:22-23`). Even at 100% survival and a grade-A lot booked at 198¢/lb, payable is capped at 180¢/lb → **270¢ per stocked fingerling < 300¢ cost**. Mortality (`0.005/day`, stage 5) and care (500¢/acre/day, stage 7) only widen the gap. This is source-only arithmetic; it proves economic non-viability but not dispatcher behavior.

## Stage-specific findings

- **FP-05 (High)** — feed cost has no feed state or weight effect; a cash-only feed mechanic is a High finding by the prompt's own rule.
- **FP-01 (Critical)** — the full fish-year economics cannot clear a positive margin under shipped constants.
