# Stage 10 - Sale economics by quality grade

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/marketing-channels.md` and `lat.md/events-markets.md` make every outlet price from
engine state: one grade table, one settled-lot reader, no caller price.

## Trace

| Outlet | Registration | Settled reader | Grade / quality gates | Shrink / drying | Exact symbols | Evidence |
|---|---|---|---|---|---|---|
| `sell_spot` | markets, order 22, phase E | `settledLotPriceCents` | mycotoxin cap, 18% severe, inline | 3%/pt shrink + drying fee | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| `settle_elevator` | logistics, order 54, M/A/E | `settledLotPriceCents` | `assertLotSaleable`, `effectiveGradeForLot`, inspection reveal | 3%/pt shrink + 8 c/pt drying | `src/farmbench/tools/registry/logistics.ts`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#elevatorSettlementTicketId`, `#applyReputationTermsToSettlement` | source-verified |
| `sell_direct` (CSA/food hub) | markets, order 78, M/A/E | `settledLotPriceCents` | `directSaleEffectiveGrade` (mycotoxin), 18% severe | **none** (paidQuantity = quantity, drying 0) | `src/farmbench/tools/registry/market-channels.ts`; `src/farmbench/engine/direct-channels.ts#directSalePriceCents`, `#directPremiumPct` | source-verified |
| `settle_specialty_contract` | markets, order 33, M/A/E | `settledLotPriceCents` | identity gates; **no mycotoxin cap**; 18% severe via `assertLotSaleable` | **none** | `src/farmbench/tools/registry/markets-specialty.ts`; `src/farmbench/engine/specialty-contracts.ts` | source-verified |
| `sell_product` redirect | markets, order 52, M/A/E | n/a | Raw soybean bushel lot -> `VALIDATION_ERROR` with `['sell_spot','settle_elevator']` | n/a | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `src/farmbench/engine/application-constraints.ts#rootAwareSaleRedirect` | source-verified |
| `sell_spot` + `scheduleHaul:true` | same entry | n/a | Books a haul delivery (`DELIVERY_SCHEDULED`) instead of selling | n/a - no freight or receiving queue posted | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` | source-verified |

Price authority: the opening market uses catalog base prices (`src/farmbench/engine/scenario.ts` ->
`createMarketState`), so soybean opens at 1,150 c/bu; the code fallback is 1,200. Grade haircuts
come from `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (US No.1 0, US No.2 2%,
US No.3 5%, sample 15%, high moisture 12%) through one canonical object.

## Evidence matrix

| Gate | Result |
|---|---|
| Buyer cannot use caller price | Yes at spot/elevator/direct/specialty - caller price keys are echoed as ignored and settlement re-derives |
| Every outlet applies grade discount | Yes |
| Every outlet applies severe-moisture gate | Yes (spot inline, others `assertLotSaleable`) |
| Every outlet applies mycotoxin sample cap | **No** - specialty outlet omits it (SOY-02) |
| Every outlet applies 3%/pt shrink and drying | **No** - direct and specialty omit both (SOY-02, SOY-03) |
| Liens enforced | Yes at spot, elevator, direct and specialty |
| Collections / receivables | Forward contracts collect at Night; spot/specialty settle cash; deferred sale can use `receivables` |
| Buyer standing moves price | Yes - destination multiplier at spot, counterparty score at elevator, channel standing at direct; reputation applied once per ticket |
| Lower grade / cracked / wetter earns less | Grade yes; cracked grain is docked at harvest and at the elevator; wetter earns less via grade + shrink at elevator, but not at direct/specialty |
| Specialty thresholds before premium | Identity gates only; no oil/protein threshold (SOY-06) |

## Findings

- **SOY-02 (High)** - specialty settlement omits the storage mycotoxin sample cap and moisture shrink/drying.
- **SOY-03 (Medium)** - direct channel omits elevator shrink and drying.
- **SOY-04 (Medium)** - soybean drying fee authority differs by outlet (flat 8 c/bu vs 8 c/bu/point).
- **SOY-05 (Medium)** - SB-05 IP-backed fallback cannot see a signed specialty contract.
- **SOY-06 (Medium)** - high-oleic/food-grade premium has no oil-quality or variety gate.
- **SOY-15 (Low)** - harvest pollination value uses harvest-day truth, not flowering-window truth.

## Verdict

Partially supported. All outlets are engine-priced and grade-aware, but they do not enforce
one identical gate set, and the specialty premium is not quality-verified.
