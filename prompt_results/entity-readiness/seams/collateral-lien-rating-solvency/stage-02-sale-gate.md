# Stage 2 — Sale gate

Verifies the release requirement is enforced at every asset sale outlet, including aliases.

| Claim | Evidence | Class |
|---|---|---|
| Single guard function | `engine/lender.ts#lienSaleGuard:663-671` combines `isCollateralPledged` and `hasLienRelease`, returning `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Current sale outlets call it | `tools/registry/` markets.ts:147,569,762; market-channels.ts:593; markets-tool-sell-spot.ts:175; logistics.ts:1370; machinery.ts:1438; machinery-auction.ts:164,419; structures.ts:174; leases.ts:774; crop-animal-expansion.ts:608; markets-specialty.ts:979; diversification.ts:81 | source-verified |
| Engine/Night paths call it | `engine/market-system.ts:1134`, `engine/perennial-blocks.ts:586`, `engine/manure.ts` equivalent via `tools/registry/manure.ts:80` | source-verified |
| Release requires payoff first | `release_lien:790-800` returns `PAYOFF_REQUIRED` with `enablingTool: 'pay_off_lien'` | source-verified |
| Aliases forward to canonical handler | `record_lien_release:1195` via `creditAliasInvoke` | source-verified |
| Specific, non-destructive refusal | `pledgedSaleAllowed:681-693` refuses before any ledger write in each calling handler | source-verified |

**Trace:** sale request → `lienSaleGuard(applications, lot/machine id)` → `SALE_REQUIRES_LIEN_RELEASE` + enabling tool, or proceeds.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **sale gate**, the current source is partially functional: `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly). No runtime provider or full test suite was run.
