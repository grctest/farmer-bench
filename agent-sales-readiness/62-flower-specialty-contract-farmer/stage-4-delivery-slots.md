# Stage 4 — Delivery slots

A booked `ContractDeliverySlot` must bind the florist delivery to a real due day, with `contractPricingType` driving the settlement variant. The contract structures are live; no florist contract can carry them.

## What works

- `ForwardMarketingContract` (`markets.ts:143-174`) carries `deliveryYearIndex`, `deliveryDay`, `deliverySlot`, `pricingVariant`, `shortfallQuantity`, `settlementCents` and `capacityBu`. `ContractDeliverySlot` is `'morning'|'afternoon'|'evening'` (`:127`) and `contractPricingType` returns `pricingVariant ?? type ?? 'forward'` (`:129-133`).
- `signForwardContract` validates the slot against the allowed set (`marketing-contracts.ts:419-420`) and defaults it to `'evening'` (`:490`); the slot constrains phase ordering at `:499`.
- `settleDueForwardContracts` is called nightly by `createMarketSystem` (`market-system.ts:315`) and prices delivery against the booked day; missed windows feed `applyDeliveryWindowMisses` (`:318`, `marketing-contracts.ts:1244-1250`).
- `settle_specialty_contract` resolves a signed contract by id (`markets-specialty.ts:551-560`) and uses its programme terms (`:555`), so a flower programme with a slot would reach the same settlement machinery.

## What is broken or missing for an AI agent

- Signing a florist programme fails at `specialtyProgrammeTerms` (`markets-specialty.ts:413`, `specialty-contracts.ts:913-915`), so no contract row with a `deliverySlot` can be created.
- `SPECIALTY_PROGRAMME_TERMS.deliveryDay` (`:622` etc.) is a single day, not a recurring slot pattern; a "recurring florist contract" has no cadence field.
- `contractPricingType` variants are forward/hta/basis/min_price/deferred_pay (`markets.ts:120-125`); there is no florist-price variant keyed to a delivered bunch grade.
- No florist buyer id exists in `get_market_standing` (`market-channels.ts:266-285`), so a booked slot has no named counterparty.

## How to fix

1. Add a `deliverySlots` (recurring cadence) field to the florist programme row (`specialty-contracts.ts:610`) and write it into `ForwardMarketingContract.deliverySlot` at signing (`markets-specialty.ts:413-470`).
2. Add a named florist buyer id to the channel and use it in `getBuyerStanding` (`buyer-standing.ts:80-125`).
3. Document which `contractPricingType` variant a bunched delivery uses (prefer `forward` with a grade-adjusted price) in the programme `premiumText`.

## Evidence

- `src/farmbench/engine/markets.ts:120-133,143-174`; `engine/marketing-contracts.ts:419-420,490,499`; `engine/market-system.ts:315-318`; `tools/registry/markets-specialty.ts:413-470,551-560`; `engine/specialty-contracts.ts:610-622`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sign_specialty_contract', { programmeId: 'florist_recurring', deliverySlot: 'morning' })` and inspect the contract row. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: throw at `markets-specialty.ts:413`. [[lat.md/events-markets#Contracts and futures]]
