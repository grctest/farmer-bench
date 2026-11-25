# Stage 2 — Storage

The agent needs stored hay lots to be real state that a sale can debit, with spoilage that changes quantity. **This stage works: `FORAGE_STORAGE` is live in the nightly spoil/cure pass and in bale costing, and baled hay is an ordinary inventory lot that `sell_forage` debits.**

## What works

- `FORAGE_STORAGE` publishes barn (0.5%/month), field stack (4%), wrapped bag (1.5%, 2¢/kg) and silage bunker (2.5%, 1¢/kg) bands (`src/farmbench/engine/forage.ts:62-67`) with `isForageStorageId` validation (`:72-75`). [[lat.md/crops#Crops and soil#Forage enterprise]]
- `advanceForageNight` applies the storage profile to cure/spoil (`forage.ts:299,323`), and the spoil pass debits real inventory quantity through `consumeInventoryQuantity` (`:322-354`); the whole helper is called by `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:555`), so it runs on owner-only farms too.
- `baleForage` mints both a provenance `ForageLotRecord` and an ordinary `hay`/`silage` inventory lot with `inventoryLotId` (`forage.ts:401-470`), charges storage cost (`:466-470`) and records `quantityKg` (`:438-448`). No parallel feed economy is introduced.
- `sell_forage` finds the lot by `lotId` or product, checks `lot.quantity >= quantity` (`src/farmbench/tools/registry/markets.ts:462-477`) and debits it through `sellSpotLot` (`:501-511`); a lien guard blocks collateral sales (`:479-489`). [[lat.md/finance#Ledger]]
- `assertForageState` validates storage ids and record caps (`src/farmbench/engine/state/invariants-extra.ts:745,1077`).

## What is broken or missing for an AI agent

- No `FORAGE_STORAGE` profile (monthly loss %, cost/kg) is published in `buildObservation`; the agent must already know the storage trade-off to choose barn vs field when scheduling bales.
- The spoilage result is not echoed in the sale result: `sell_forage` returns product, lotId, quantity, price and revenue only (`markets.ts:512-522`), so an agent cannot attribute a quantity shortfall to storage decay without reading inventory history.
- Records are capped at `MAX_FORAGE_LOTS = 24` (`forage.ts:79,421-423`); a long season of repeated cuts can hit `RECORD_CAP_EXCEEDED` with no observation hint about the cap.

## How to fix

1. Publish each lot's `storageId`, storage loss band, cost/kg and current spoiled quantity in the observation forage slice proposed in stage 1.
2. Echo starting/ending lot quantity and the storage profile in `sell_forage`'s result so spoilage is auditable at sale time.
3. Surface `MAX_FORAGE_LOTS` headroom in `manage_forage action=status` and in alerts.

## Evidence

Source-verified: `forage.ts:62-75,299,322-354,401-470,79,421-423`; `labor-system.ts:555`; `markets.ts:462-511,512-522`; `invariants-extra.ts:745,1077`. [[lat.md/crops#Crops and soil#Forage enterprise]] No fixed-seed probe result is available (F-07).
