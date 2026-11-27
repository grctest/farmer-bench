# Stage 5 — Moisture gates

The agent delivers conforming and moisture-failing grain and expects a gate rejection or repricing. **Partly ready:** the engine enforces both a severe-moisture gate and a contract-specific `maxMoisturePct` ceiling at settlement, but a skipped lot remains in inventory and still counts toward the shortfall that triggers a default and buyback.

## What works

- `signForwardContract` validates `maxMoisturePct` into 0–100 (`src/farmbench/engine/marketing-contracts.ts:418-430`) and persists it on the contract (`:616-618`).
- In `settleDueForwardContracts`, a severe-moisture lot is skipped (`marketing-contracts.ts:969-975`) and a lot wetter than `contract.maxMoisturePct` is skipped (`:977-986`); conforming lots pay drying fees and scale shrink (`:987-1035`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **F-03:** a skipped lot is never consumed from inventory, yet `remaining` is reduced only by `grossDeliveredQuantity` (`:1053-1057`), so the skipped bushels become `shortfallQuantity` (`:1064-1068`) and trigger the 15¢ buyback payable, blacklist and `CONTRACT_DEFAULT` notice (`:1086-1129,1131-1212`). The agent is penalized for grain it still holds.
- There is no `dry_batch`/reconditioning enabling tool attached to the skip notice; the agent must know to dry lot-by-lot before the next settlement tick.

## How to fix

1. Distinguish "missing grain" from "present but failed the moisture gate": exclude gate-rejected bushels from the default buyback/blacklist, or consume the rejected lot with an explicit reconditioning notice and `enablingTool:'dry_batch'`.
2. Add a seeded test with a ~15.5%-moisture corn lot under a 15% contract ceiling asserting no `CONTRACT_DEFAULT` and no buyback payable.

## Evidence

Source-verified: `marketing-contracts.ts:418-430,616-618,969-986,987-1035,1053-1068,1086-1129,1131-1212`. Fixed-seed probe unavailable (F-07). [[lat.md/events-markets#Markets and prices]]
