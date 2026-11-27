# Stage 4 — Certified sale

Stage verdict: Fully supported by source — the premium gate is enforced on the live sale paths with engine-derived pricing; no runtime dispatch was probed.

## Scope

Harvest and sell through `sell_spot`, `sell_direct`, `settle_elevator`, or specialty/contract outlets; trace `resolveCertificationSale` and `certificationRecordsComplete` for gate parity and caller-price rejection.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Provider schema / fallback / aliases | product aliases normalized in `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (`TOOL_ARG_ALIASES`); generated keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | each sale handler calls `resolveCertificationSale` before applying price: `markets-tool-sell-spot.ts:275`, `market-channels.ts:559`, `registry-livestock-sales.ts:443` | source-verified |
| Engine mutation | `src/farmbench/engine/certifications.ts#resolveCertificationSale` returns `premiumPct` (0 when records incomplete or audit-suspended); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` ignores caller marks | source-verified |
| Scheduler / Night caller | sale is synchronous; no scheduler dependency for certification premium | source-verified |
| Persisted state / invariants | `resolveCertificationSale` can suspend applications and append notices; safe-integer sale amounts enforced in `sellSpotLot` | source-verified |
| Observation | `get_certifications` discloses `recordsComplete`; sale response carries `certificationPremiumPct` and withholding reason | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` posts cash/receivables once; `src/farmbench/engine/scoring.ts#computeDetailedNav` reads cash/inventory | source-verified |

## Positive path

A certified `organic_transitional` crop with `recordCount >= expectedRecords` sells at the 9% premium; `resolveCertificationSale` returns `premiumPct` and each outlet multiplies the engine-derived settled price. `settledLotPriceCents` never accepts a caller price override.

## Negative / guard path

Incomplete records with a failed seeded audit set `premiumPct` to 0, suspend the application, and post `CERTIFICATION_PREMIUM_WITHHELD`; crops not covered by a definition get 0; liens/delivery constraints can block specific outlets (`src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/compliance.ts#auditComplianceFilings`).

## Source citations

- `src/farmbench/engine/certifications.ts#resolveCertificationSale`, `#certificationRecordsComplete`, `#certificationPremiumPct`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`
- `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, `#auditComplianceFilings`

## Findings

No stage-specific finding. Gate parity across the three traced outlets is grounded in current source; alternate contract outlets were not exhaustively enumerated.
