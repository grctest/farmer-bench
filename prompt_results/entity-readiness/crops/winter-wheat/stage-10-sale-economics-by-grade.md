# Stage 10 — Sale economics by quality grade

**Verdict: Fully functional.** Every grain outlet prices from persisted lot truth with one canonical grade-discount table; caller prices are ignored; reputation, moisture dockage, shrink, freight, liens and collections are applied. The only wheat-specific gap is the absence of a wheat contract/fallback programme (WW-06), which is an economics-channel gap rather than a settlement-integrity defect.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| 600¢/bu winter-wheat spot reference in catalog | `winter_wheat.json:64-68` (`base_price.amount_cents: 600`) | source-verified | Exposed | pass |
| Channels `spot_elevator`, co-op, `direct_csa`, `food_hub` | `tools/registry/markets.ts`, `market-channels.ts`, `markets-specialty.ts`, `coop-system.ts` | source-verified; committed-artifact `lat.md/tool-catalog.md:29` | Exposed | pass |
| `settledLotPriceCents` used by every outlet, caller price ignored | callers in `markets.ts#sellSpotLot:623-654`, `markets-tool-sell-spot.ts:397-432`, `market-channels.ts:665`, `markets-specialty.ts:1041`, `logistics.ts:1201`, `lease-engine.ts:130`, `animal-enterprises.ts:768` | source-verified | Effective | pass |
| Payable price ≤ graded market quote; no caller-price mint | `market-sale-paths.ts#settledLotPriceCents:108-182` uses `Math.min(booked, gradeAdjustedMarketPrice)` and `qualityAdjustedPriceCents:61-69` | source-verified | Effective | pass |
| `buildSettlementTicket` / freight / shrink / moisture dockage / liens / collections | `elevator.ts#buildSettlementTicket:755`, `#elevatorSettlementCents:271`, `marketing-contracts.ts#settleDueCollections`, `lender.ts#lienSaleGuard`, `markets-tool-sell-spot.ts:377-509` | source-verified | Effective | pass |
| `sell_spot` with `scheduleHaul:true` and `sell_product` redirect agree | `market-sale-redirect.ts`, `lat.md/tool-catalog.md:29` (crop product returns `redirect: ['sell_spot','settle_elevator']`) | source-verified + committed-artifact | Reachable | pass |
| Buyer standing / reputation moves price by published bands | `markets-tool-sell-spot.ts:430-431` (`destStanding.score`, `deliveryMissPenaltyCents`), `reputation.ts#reputationPriceMultiplier`, `direct-channels.ts#clampStanding` | source-verified | Effective | pass |
| Sprout-damaged / lower-grade wheat earns less cash | lower grades via `GRADE_DISCOUNTS` pass; sprout damage has no grade or lot field | source-verified | Effective | partial (WW-04) |
| Straw sale settled from persisted truth, no double count with grain | no registered wheat-straw sale path exists | source-verified | Executed | fail (WW-05) |
| Wheat contract fallback 0.8 on quality failure | `CONTRACT_GATED_CROPS` excludes wheat (`timing-curves.ts:808-813`); `contractSettlementMode` returns `'contract'` for wheat; 0.8 never applied (WW-06) | source-verified | Effective | partial |

## Full trace

**Public tool/action + exact schema.** `sell_spot` (markets, `*`) accepts `cropId`/`crop`, `lotId`, `quantity`, `deliveryDest`, `scheduleHaul`, `dry_run` (`markets-tool-sell-spot.ts#sellSpotTool`), plus alias keys from `registry-types.ts#TOOL_ARG_ALIASES`. `settle_elevator`, `sell_product` (redirect), `sign_forward_contract`, `settle_contract`, `ship_to_market`, `manage_storage` are the other outlets. (source-verified)

**Registration/availability predicate.** One `sell_spot` registration; `TOOL_REGISTRY` uniqueness at `registry.ts:432-441`; `providerVisibleTools():520` keeps it visible; `availableToolsForState():498-504` plus dry-run wrapping for the `markets` domain (`tool-domains.md:17` committed-artifact). `sell_product` is advertised only once a herd exists and returns a redirect for crop products. (source-verified)

**Handler.** `markets-tool-sell-spot.ts#sellSpotTool.invoke` (`:288-509`), `markets.ts#sellSpotLot:654`, `elevator.ts#buildSettlementTicket:755`, `market-channels.ts#marketChannelsToolEntries` for direct/CSA/food-hub, `markets-specialty.ts` for contracts. (source-verified)

**Engine mutation.** `sellSpotLot` decrements the *same* graded lot by id, posts cash/crop-sales ledger entries and records buyer standing; freight, shrink, drying fee, queue, friction and mycotoxin sample-grade override reduce cash before posting (`markets-tool-sell-spot.ts:377-509`). (source-verified)

**Scheduler/Night caller.** `market-system.ts#createMarketSystem` runs delivery-window misses, forward collections and elevator queue throughput; registered in `systems.ts:198`. (source-verified)

**Persisted state + invariants.** Lot quantity/value updated idempotently; `assertNonNegativeInteger` on sale quantities (`lat.md/remediation-state.md:15` committed-artifact); `assertStateInvariants` validates inventory IDs and ledger balance. (source-verified + committed-artifact)

**Observation/alert.** `get_market_prices`, `get_storage_risk` (`observability.ts:150-179`), `get_profit_levers`; rejections are specific (`ELEVATOR_REJECTED` with `enablingTool`, `DELIVERY_DEFERRED`, `INSUFFICIENT_QUANTITY`) and non-destructive. (source-verified)

**Ledger/NAV settlement.** `postLedgerEntry` posts cash and crop sales; `scoreFarmRun` reads cash, receivables, inventory and liens; `specialtyCropEconomicsBand` is advisory-only with no callers (WW-09). (source-verified)

**Exact source symbols.** `market-sale-paths.ts#GRADE_DISCOUNTS:22`, `#qualityAdjustedPriceCents:61`, `#settledLotPriceCents:108`; `elevator.ts#buildSettlementTicket:755`, `#elevatorSettlementCents:271`; `markets.ts#sellSpotLot:654`; `markets-tool-sell-spot.ts:288-509`; `reputation.ts#reputationPriceMultiplier`; `timing-curves.ts#CONTRACT_GATED_CROPS:808`, `#CONTRACT_FALLBACK_FACTOR:820`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`. (source-verified)

**Findings touching this stage.** WW-04 (High), WW-05 (High), WW-06 (Medium), WW-09 (Medium). See `findings-and-fixes.md`.
