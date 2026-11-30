# Gate 8 — Valued and refused correctly

Every outlet consumes the same persisted grade/quantity truth; no relabel, weaker outlet or caller price mints premium.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_fish` accepts `quantityLb` (and optional `lotId` used only by the lien guard); `harvest_fish_pond` mints `productId:'fish'` lots with no caller grade/price argument. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 600-631; `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` |
| Registration/availability predicate | `sell_fish` domain `markets`, phase `M/A/E`; `lienSaleGuard` can refuse with `SALE_REQUIRES_LIEN_RELEASE` / `release_lien`. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 605-618; `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Handler | `sellFish` refuses `INVALID_QUANTITY`, `DEAD_FISH_NOT_SALEABLE` (any fish lot grade `dead` or non-positive quantity), `INSUFFICIENT_INVENTORY`; no caller-supplied price is read. | `src/farmbench/engine/animal-enterprises.ts#sellFish` lines 998-1021 |
| Engine mutation | Grade comes from `fishGrade(healthPct)` with thresholds `A>=85`, `B>=70`, else `C`; immature harvests are downgraded to `B`/`C` when that multiplier is worse. | `src/farmbench/engine/animal-enterprises.ts#fishGrade`, `#FISH_GRADE_HEALTH_THRESHOLDS`, `#harvestFishPond` lines 832-842 |
| Scheduler/Night caller | Sale is a direct tool action, not a Night system; market pricing is resolved through `settledLotPriceCents` on the same call. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/systems.ts#createStandardSystems` |
| Persisted state | Lot `grade`, `quantity`, `valueCents` are persisted at harvest; sale consumes `lot.grade` and `lot.valueCents/quantity` as cost basis. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` lines 864-873, `#sellFish` lines 1025-1062 |
| Observation/alert | `get_fish_pond_status` publishes `FISH_GRADE_MULTIPLIER` and grade thresholds; no pre-sale lot-grade tool is dedicated to fish. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 650-664 |
| Recovery action | Timely paid care before harvest can raise the persisted health-derived grade; it cannot relabel an existing lot. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, `#fishGrade` |
| Buyer/disposal gate | `FISH_GRADE_MULTIPLIER` (`A 1.1`, `B 1`, `C 0.85`) is distinct from general `GRADE_MULTIPLIERS`; `buyerChannelGate` serves honey only and is never applied to fish. Alternate livestock and catalog-channel outlets reject un-mapped `fish`. | `src/farmbench/engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIER`; `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS`; `src/farmbench/engine/apiary-quality.ts#buyerChannelGate`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#isMappedLivestockProduct` |
| Ledger/NAV settlement | Sale uses `gradedQuoteCents = max(1, round(fishProvisionalPrice() * multiplier))` and `settledLotPriceCents`, so payable is bounded by the lot basis and the grade-adjusted quote; cash is debited, `livestock_sales` credited once. | `src/farmbench/engine/animal-enterprises.ts#sellFish` lines 1030-1071; `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` |

Verified anti-laundering properties: caller cannot set grade or price; A/B/C multipliers differ from the general table; no honey buyer gate is transferred; no generic catalog channel lists `fish`; liens and grade come from persisted state.

- **MISSING — a dedicated fish buyer/processor/refusal gate beyond `sellFish`.** No fish equivalent of `buyerChannelGate` exists; a product decision would be required to add one.
- **MISSING — a producer of a `dead`-graded fish lot.** Harvest only emits `A`/`B`/`C`, so `DEAD_FISH_NOT_SALEABLE` is a defensive guard that normal flow cannot reach (finding F-09); dead stock instead disappears as reduced `fingerlings` plus the 5-cent/fish disposal posting.

Verdict: Partially functional
Evidence class: source-verified
