# Stage 2 — Storage

The agent needs stored hay lots to be real, persistent state that a sale can debit (and that spoilage can consume). This stage works: `FORAGE_STORAGE` drives genuine nightly inventory loss, `baleForage` mints a real `hay`/`silage` inventory lot, and `sell_forage` debits that same inventory through `sellSpotLot`. Storage is not a notice-only decoration.

## What works

- `FORAGE_STORAGE` (`src/farmbench/engine/forage.ts:68-73`) publishes four storage kinds with monthly loss bands (barn 0.5 %, field 4 %, bag 1.5 %, bunker 2.5 %) and per-kg cost; it is consumed by `baleForage` for storage cost (`:421,458-465`) and by `advanceForageNight` for spoilage (`:322-344`). [[lat.md/crops#Forage enterprise]]
- `advanceForageNight` is a live nightly pass — called from `labor-system.ts:9,549` inside the canonical tick — and it **consumes real inventory**: `consumeInventoryQuantity(inventory, held.id, lossKg)` at `forage.ts:333-344`, with the lot's `quantityKg` and `qualityPct` reduced at `:345-354`. Stored hay genuinely shrinks over time.
- `baleForage` (`forage.ts:395-505`) mints a `hay` (or `silage` for corn) inventory lot with `productId`, `quantity`, `unit:'kg'`, `valueCents` and a `storageQuality` record (`:477-500`), plus a provenance `ForageLotRecord`. The work-order settlement path `applyForageWorkOrderCompletion` (`:508-561`) is wired from `crop-operations.ts:30,1027`, so mow/rake/bale work orders mutate the seam.
- `sell_forage` debits that inventory lot: it locates `state.inventory` by `lotId`/product (`markets.ts:977-993`) and `sellSpotLot` reduces quantity and book value (`engine/markets.ts:436-444`). Probe: a 1000 kg hay lot sold 100 kg successfully (`ok:true`, `OK`).

## What is broken or missing for an AI agent

- The inventory lot minted by `baleForage` carries no `testedRfv` (`:477-500`), so although storage is real, the storage→test→sale chain drops the test attribute at the inventory boundary (see Stage 3). Storage itself is sound; the seam is one layer up.
- Spoilage is driven by `FORAGE_STORAGE.monthlyLossPct` and a seeded daily roll, but there is no per-storage read exposed beyond `manage_forage status`'s `storageId` and static `bands.storage`; an agent cannot see the *realised* cumulative loss per stored lot, only the band definition (`registry-work-order-forage.ts:152-159`).

## How to fix

- Persist and echo a `storageLossKg` / `qualityPct` reconciliation per lot in `manage_forage status` so the agent can see realised spoilage, not just the band.
- Carry `testedRfv` onto the minted inventory lot at `baleForage` (or have the lab resolution write it through) so storage lots remain the single priced object — this is the prerequisite for Stage 3/4 fixes.

## Evidence

Source-verified: `forage.ts:68-73,322-354,395-505,508-561`; `labor-system.ts:9,549`; `crop-operations.ts:30,1027`; `registry-work-order-forage.ts:152-159`; `engine/markets.ts:436-444`; `markets.ts:977-993`. Work-order binding/activation: `manage_forage schedule` → `createOperationWorkOrder` (`registry-work-order-forage.ts:58-66`), which binds a machine/operator or queues via the shared work-order path. Probe: 100 kg of 1000 kg stored hay debited with `OK`. [[lat.md/tool-domains#Work-order tools]]
