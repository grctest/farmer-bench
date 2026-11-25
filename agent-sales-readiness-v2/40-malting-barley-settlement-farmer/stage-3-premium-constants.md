# Stage 3 — Premium constants

The published premium and feed discount must be consumed by a payment. Current source applies both on the specialty and elevator paths, but not on `sell_spot`.

## What works

- `MALTING_PREMIUM_CENTS_PER_BU = 150` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` are defined at `src/farmbench/engine/market-sale-paths.ts:197-198` alongside `MAX_IP_PREMIUM_CENTS_PER_BU` (`:199`). [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
- Specialty settlement builds `feedPrice = max(1, price − 40)` and `contractPrice = price + 150` (`src/farmbench/tools/registry/markets-specialty.ts:1208-1211`) and passes them to `maltingBarleySettlementCents` (`:1224-1229`), which posts real cash through `postSpecialtySettlement` (`:1231-1245`).
- Elevator settlement repeats the same constants: `contractPriceCents: price + MALTING_PREMIUM_CENTS_PER_BU`, `feedPriceCents: max(1, price − MALTING_FEED_DISCOUNT_CENTS_PER_BU)` (`src/farmbench/tools/registry/logistics.ts:1124-1131`), gated on `lot.grade === 'malting' || 'feed'` (`:1120-1123`).
- `postSpecialtySettlement` posts a balanced cash/crop_sales entry (`markets-specialty.ts:1381-1401`) and scoring counts cash in NAV (`src/farmbench/engine/scoring.ts:404,490-511`).

## What is broken or missing for an AI agent

- `sell_spot` has no MALTING references (grep across `src/farmbench/tools/registry/markets.ts` finds none); it prices a malting-grade lot only from `settledLotPriceCents`. An agent that uses the ordinary spot path forfeits the entire 150¢/bu premium, so the premium depends on which tool is called rather than on the grain's spec.
- The harvest `valueFactor` (1.00–1.08) already sits in `valueCentsPerUnit` (`crop-completion.ts:949-950`), and the additive 150¢ premium stacks on top with no published combined band or calibration test. [[lat.md/validity#Validity#Calibration and performance]]
- The same 150¢ rate is duplicated in `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:645`) and `market-sale-paths.ts:197`, with no invariant tying them.

## How to fix

1. Funnel all grain sales through one engine quote that applies the malting premium/discount once, regardless of outlet; or make `sell_spot` reject malting-grade lots with a redirect to `settle_specialty_contract`/`settle_elevator`.
2. Publish a calibration band for the combined harvest factor + premium and assert it in a seeded test.
3. Derive the 150¢ constant from programme terms (one authority). [[lat.md/events-markets#Markets and prices]]

## Evidence

`market-sale-paths.ts:197-199`; `markets-specialty.ts:1208-1229,1381-1401`; `logistics.ts:1120-1131`; `markets.ts` (no MALTING matches); `specialty-contracts.ts:645`; `crop-completion.ts:949-950`; `scoring.ts:404,490-511`. Source-verified; probe unavailable. [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
