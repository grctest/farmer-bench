# Stage 5 — Settlement

## Intended behaviour

Each enterprise's output mints and settles once, the shared costs are allocated once, and NAV holds all three asset buckets with no double count.

## Trace

1. **Exposed** — `source-verified`.
   - Sale outlets: `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`), `sell_direct` (`market-channels.ts`), `settle_elevator` (`logistics.ts`), `sell_product` (`markets.ts`, which handles milk/honey/processed lots and redirects crop ids), `markets-specialty.ts`, plus `flower-enterprise.ts` and `lease-engine.ts` helpers.
   - NAV read: `get_nav_breakdown` / `get_scorecard` read `computeNav`.

2. **Reachable** — `source-verified`.
   - All outlets are provider-visible (`availableToolsForState` phase and domain gates); `sell_product` is specially retained for apiary-only farms and stored livestock-product lots (`registry.ts:1127-1146`).
   - `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`) takes the minimum of the lot's booked value and the engine market quote, applies grade and buyer standing, and refuses with a specific code when a lot cannot be sold.

3. **Executed** — `source-verified` (static).
   - Every sale handler routes through `settledLotPriceCents`: `markets-tool-sell-spot.ts:632`, `market-channels.ts:1305`, `logistics.ts:1886`, `markets-specialty.ts:1395`, `registry-livestock-sales.ts:769`, `animal-enterprises.ts:1710`, `markets.ts:891`, `flower-enterprise.ts:575`, `lease-engine.ts:157`.
   - The lot's `quantity` is decremented/removed by the same handler that posts the ledger entry, so a second sale cannot re-sell the same lot. `recordSettlement`/`postLedgerEntry` posts the balanced cash/income entry once per call.

4. **NAV** — `source-verified`.
   - `computeNav` (`src/farmbench/engine/scoring.ts:1141`) → `navCore` → `collectRawSums` (`:847`) → `assembleNav` (`:992`).
   - The three enterprises' asset buckets are distinct and each summed once:
     - **Dairy**: herd value in `livestock` (`state.livestock.reduce(... herd.valueCents)`) + milk lots in `inventory`; `weanedHeadPremium` a separate bucket.
     - **Greenhouse**: the built greenhouse is appended to `state.structures` by `buildProtectedStructure`; value lands in `structures` (0.55 forced haircut) exactly once, and its `field.protectedStructure` is not valued by `landMarketValueCents` or `cropValues`.
     - **Apiary**: colony value in `apiary` (`state.apiary.reduce(... colony.valueCents)`), honey lots in `inventory`.
   - Linked infrastructure assets are excluded from the separate infrastructure bucket when a linked structure prices them: `linkedInfrastructureAssetIds` in `collectRawSums` (`:860-874`) calls `infrastructureAssetNavValueCents(state, linkedInfrastructureAssetIds)`.
   - `assembleNav` excludes audit-only buckets from the total: `infrastructureAssetNavCents`, `manureFacilityNavCents`, `fieldTileNavCents`, `landEnterpriseReceivable` are exposed on the breakdown but not added into `total` (`assembleNav` total expression excludes them). This is the land-enterprise double-count removal confirmed at the current symbol.
   - `termLoanDebt` excludes mortgages already in `outstandingObligationsCents`, so debt is not double-counted; `obligations` includes decommission liability (`decommission-book:` once key) and the MMP fee liability.

5. **Settled / durable** — `source-verified`.
   - `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:198`) calls `terminalSettlementPayout` (`scoring.ts:1825`) only on the forced-liquidation basis; holding attempts post nothing.
   - Year-end energy/battery export settlement uses once keys (`energy-settlement:`, `biogas-settlement:`, `power-export-settlement:`).
   - Scoring policy hash/version pins NAV semantics; the breakdown reconciles to `computeNav` totals.

6. **Gap: shared cost allocation** — `source-verified`.
   - `LedgerPosting` (`src/farmbench/engine/ledger.ts:32`) has `id`, `day`, `phase`, `tick`, `memo`, `entries`, `onceKey` — no `enterpriseId`/cost-centre field.
   - `postWorkOrderCosts` (fuel/wear), `postFlowerCoolerOperatingCost`, `advancePowerNight` (generator fuel) and `chargeGreenhouseEnergy` all post farm-level accounts only. The three enterprises' shared costs are **debited once** but cannot be attributed/split across them → **TESC-01** (still open).
   - There is no per-enterprise P&L report; an agent can only reconstruct allocation from the ledger memo text (free-form), not from a structured field.

7. **Repeatable / economical** — not established (no runtime probe).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Every sale outlet prices through `settledLotPriceCents` | `source-verified` | `market-sale-paths.ts#settledLotPriceCents`; 9 outlet call sites listed above |
| Sale removes/reduces the lot so a second sale cannot duplicate | `source-verified` | `markets-tool-sell-spot.ts` settlement path; `registry-livestock-sales.ts` |
| NAV sums dairy/livestock, greenhouse/structure, apiary buckets separately, once | `source-verified` | `scoring.ts#collectRawSums`, `#assembleNav` |
| Linked infrastructure assets are excluded from the separate bucket | `source-verified` | `scoring.ts:860-874` |
| Audit-only buckets are excluded from total (land-enterprise double-count resolved) | `source-verified` | `scoring.ts#assembleNav` (`total` excludes `landEnterpriseReceivable`) |
| Mortgage debt is not double-counted in `debt` + `obligations` | `source-verified` | `scoring.ts#collectRawSums` (`isLandMortgageLoanId`) |
| No per-enterprise cost allocation on ledger postings (TESC-01) | `source-verified` | `engine/ledger.ts#LedgerPosting`; `postWorkOrderCosts`, `postFlowerCoolerOperatingCost`, `advancePowerNight` |
| Terminal settlement posts once on the forced basis | `source-verified` | `season/attempt.ts#terminalSettlementPosting`, `scoring.ts#terminalSettlementPayout` |
| A full three-enterprise season settles to a terminal score | not established | no runtime probe |

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Not runtime-probed; source shows all outlets share one price authority |
| Effective | Pass with caveat — outputs price via `settledLotPriceCents`; shared costs are posted once but not enterprise-allocated (TESC-01) |
| Observable / recoverable | Pass (refusal codes, lot ids, breakdown reconciliation) |
| Settled / durable | Pass (once keys, terminal settlement forced-basis only) |
| Repeatable / economical | Not established |

