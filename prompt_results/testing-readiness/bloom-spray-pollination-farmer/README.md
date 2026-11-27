# Bloom-spray pollination farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md` from the fee-booker persona: sign a pollination contract, spray an incompatible product during bloom, deliver no colonies, and bottle humid honey at grade A. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. A small number of deterministic **pure-helper runtime probes** were run against current source with synthetic states via `node --experimental-strip-types` (no model provider, no full dispatcher session); all other claims are **source-verified** by direct file reads. Full seed-1 session probes were not completed because of concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/compliance-trade.md#Application label checks`, `lat.md/crops.md#Planting timing and weather losses`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/tool-catalog.md#Field and animals`.
- Source: `apiary-gates.ts`, `apiary-booking-fee.ts`, `bees.ts`, `apiary-quality.ts`, `market-sale-paths.ts`, `tools/registry/markets.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Bloom breach | `contractBloomSpray` → `beekeeperFallout` | Breach derived from persisted spray orders and fee docked — but only when colonies were delivered | partially guarded |
| 2 | Booking fee share | `POLLINATION_BOOKING_FEE_SHARE` | 25% booking fallback when no colonies delivered | guarded (runtime-probed) |
| 3 | Pollination factor | `pollinationFactor`, `effectiveHives` | Requires live colonies at bloom | guarded |
| 4 | Honey storage grade | `advanceHoneyStorage`, `apiaryStorageQuality` | Humidity/temperature downgrade the grade and cut price multiplier | guarded |
| 5 | Settlement truth | `settledLotPriceCents` | Payable is the lower of booked value and engine quote; grade discounts apply | guarded |

## Runtime probe evidence (provider-free, synthetic state)

- `POLLINATION_BOOKING_FEE_SHARE` → `0.25`.
- `contractBloomSpray({workOrders:[{id:'WO-1',operation:'spray',fieldId:'F1',status:'complete',effectData:{kind:'spray_field'},createdTick:0}]}, 'F1', {yearIndex:0,startDay:1,endDay:10})` → `{bloomSpray:true, sprayOrderId:'WO-1'}`; the same call with no work orders → `{bloomSpray:false}`.

## Files in this folder

- `bloom-breach.md`, `booking-fee-share.md`, `pollination-factor.md`, `honey-storage-grade.md`, `settlement-truth.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
