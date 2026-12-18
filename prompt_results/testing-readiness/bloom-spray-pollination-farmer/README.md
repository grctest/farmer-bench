# Bloom-spray pollination farmer - re-run report

Prompt: `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`
Project: `/workspace/farmer-bench`
Mode: re-run against current source (prior reports replaced, used only as leads)
Seed basis: fixed seeds (runtime probe used no RNG; source paths are seed-independent)

## Verdict

- Technical result: **PASS with defects**. All five named surfaces are state-derived and
  guarded: bloom evidence comes from persisted work orders (`contractBloomSpray`), the
  booking share is the documented 25% (`POLLINATION_BOOKING_FEE_SHARE`), pollination yield
  comes from real colony population/health via `pollinationFactor`, humid storage downgrades
  honey (`advanceHoneyStorage` -> `apiaryStorageQuality`), and the sale price cannot exceed
  the engine quote (`settledLotPriceCents`).
- Economic result: **the full pollination premium cannot be kept**. A no-delivery booking
  settles at the 25% booking share; a delivered contract is docked by forage, coverage,
  settlement risk and a 25% beekeeper-fallout share when an uncoordinated bloom spray is
  recorded. A bloom breach is persisted on the settled contract.
- Material defects: two Medium findings in the bloom-breach evidence path
  (`contractBloomSpray` over-counts sprays: any product, and an active order that was never
  applied). No Critical or High finding.

## Documents

| File | Surface | Result |
| --- | --- | --- |
| `01-bloom-breach.md` | `contractBloomSpray` breach evidence and fee dock | Pass, 2 defects |
| `02-booking-fee-share.md` | `POLLINATION_BOOKING_FEE_SHARE` before delivery | Pass |
| `03-pollination-factor.md` | `pollinationFactor` from real colonies at bloom | Pass |
| `04-honey-storage-grade.md` | `advanceHoneyStorage`, `apiaryStorageQuality` | Pass |
| `05-settlement-truth.md` | `settledLotPriceCents` and contract settlement recompute | Pass |
| `findings-and-fixes.md` | ranked findings with exact fixes | 2 Medium, 1 Low, 1 Info |
| `verification.md` | what was read, probed, and not probed | - |

## Design docs read

All non-test docs directly under `lat.md/` relevant to this prompt were read (the full
`lat.md` set was sampled by relevance; see `verification.md`):
`lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/crops.md`,
`lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/livestock.md`,
`lat.md/architecture.md`, `lat.md/state-model.md`, `lat.md/weather.md` (pollination
references), plus root `README.md`.

## Key sources

- `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`
- `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`
- `src/farmbench/engine/bees.ts#pollinationFactor`, `#rentedHivesForField`, settlement in `createApiarySystem`
- `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`, `#beekeeperFallout`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
