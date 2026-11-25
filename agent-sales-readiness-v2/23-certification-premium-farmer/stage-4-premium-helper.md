# Stage 4 — Premium helper

The agent needs `certificationPremiumPct` to multiply a settled price. **Works at settlement, misleading at the public API:** the resolver now calls the helper and gates it on records, so the premium is real; the helper's default still ignores records/audit when called directly.

## What works

- `certificationPremiumPct(state, definitions, cropId, clock, options?)` (`src/farmbench/engine/certifications.ts:166-189`) computes the best active rate covering the crop, and honours `options.requireRecords` via `certificationRecordsComplete` (`:180-185`). [[lat.md/compliance-trade#Certifications]]
- `resolveCertificationSale` calls it twice: once for the eligible rate (`:468-473`) and once with `{requireRecords:true}` for the payable rate (`:474-480`). This is a live production caller chain, not an advisory helper.
- The payable rate is applied to revenue in all three public sale handlers: `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:284,436`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:559,676`) and `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:452,704-710`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-06:** the helper defaults `requireRecords` to false, and is exported from `src/farmbench/public/engine.ts:357` and `src/farmbench/public/engine-finance.ts:14`; a margin-planning caller sees the full 9% even when records are missing and the sale will pay 0.
- The eligible-rate vs payable-rate distinction is only visible in `premiumWithheldReason` on the resolver outcome (`certifications.ts:511-533`), not in the public helper's return type, so an agent cannot discover the gap from the API alone.
- Tests compare helper and resolver (`tests/unit/tools/p0-specialty-gates-integrity.test.ts:313-350`) but no invariant forces them to agree by default.

## How to fix

1. Default `requireRecords` to true and make callers opt out explicitly, or remove the helper from the public barrels so the resolver is the single rate authority.
2. Return `{eligiblePct, payablePct, withheldReason}` from the helper so the audit gap is explicit.
3. Add a test asserting helper and settled sale agree for both a filed and unfiled claim. [[lat.md/validity-evidence#Automated evidence assembly]]

## Evidence

`src/farmbench/engine/certifications.ts:166-189,468-480,511-533`; `src/farmbench/public/engine.ts:357`; `src/farmbench/public/engine-finance.ts:14`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:284,436`; `src/farmbench/tools/registry/market-channels.ts:559,676`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:452,704-710`. Probe unavailable (shared-mount EIO).
