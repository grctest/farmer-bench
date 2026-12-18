# Gate 7 - Recoverable at real cost

**Verdict: Partially functional.**

Most legacies have a paid recovery that charges once and keeps history. One persisted legacy - the material-vector health episode - has no clearance writer at all, and the honey storage clock has no paid recovery because it resets for free.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | Dormant pruning `prune_perennial_block`, thinning `thin_perennial_fruit`, deep tillage through the tillage work-order path (`start_work_order`), loan/collateral tools `pay_off_lien`/`release_lien`, waste collection `collect_waste`, vet/health actions in the livestock domain. Schemas are the closed provider schemas generated from handler reads (`fallbackArgKeysFor`). |
| Registration and availability predicate | `TOOL_REGISTRY` superset filtered by `availableToolsForState`; perennial tools in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (orders 147-150.85, `lat.md/tool-catalog.md`, committed-artifact); collateral aliases through `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`. |
| Handler | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (line 512); tillage completion in `src/farmbench/engine/crop-operations.ts`; `src/farmbench/engine/lender.ts#lienSaleGuard`. |
| Engine mutation | Deep rip: `deepCompaction = clamp((field.deepCompaction ?? field.compaction ?? 0) * (1 - 0.55*deepRelief) + uplift*0.15)` and `rootingDepthCm = min(200, max(existing, 60 + deepRelief*60))` (`crop-operations.ts`, lines 1931-1951). Prune clears `frostInjuryPct` and stamps `lastPruneYearIndex`, posting cash. |
| Scheduler/Night caller | Tillage work-order completion via the scheduler; `src/farmbench/engine/finance-system.ts#createFinanceSystem` for the debt legs. |
| Persisted state | `FieldState.deepCompaction`, `rootingDepthCm`, `PerennialBlockState.lastPruneYearIndex/lastPruneDay`, `frostInjuryPct`; `programsState.applications` lien-release markers; `finance.termLoans`; `ledger.postings`. |
| Observation/alert | `deepCompactionCarryoverAlerts`, `perennialBlockAlerts` (`perennial:prune:<fieldId>`, `perennial:frost:<fieldId>`), lien refusal `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. |
| Recovery action | Ripping, pruning, thinning, repayment, treatment, waste pickup. |
| Buyer/disposal gate | `lienSaleStatusForLot`/`lienSaleGuard`; `livestockSaleGate`. |
| Ledger/NAV settlement | Every paid action posts through `postLedgerEntry`; NAV re-reads the relieved field/block/loan. |
| Exact source symbols | `src/farmbench/engine/crop-operations.ts` (deep-rip seam); `src/farmbench/engine/perennial-blocks.ts#pruneBlock`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode`. |
| Evidence class | source-verified for engine helpers; committed-artifact for the tool-group registration. |

## Proof
- Deep ripping is a real bounded recovery: it reduces `deepCompaction` by up to 55% of the reach-scaled value and raises rooting depth, and it is the only writer of the deep layer besides ordinary tillage.
- Prune recovery is season-keyed and persists: `pruneBlock` stamps the season start year, and `perennialBlockFactor` only multiplies the 0.85 unpruned penalty when `lastPruneSeasonStartYear(block, profile) !== pruneSeason` (`perennial-blocks.ts`, lines 1477-1483), so one prune pays once per season without erasing yield history.
- Lien blocks have a named paid path and a marker: a refused structure sale writes `COVENANT_COLLATERAL_SALE_MARKER` and returns `SALE_REQUIRES_LIEN_RELEASE` (`lat.md/tool-plumbing.md`, committed-artifact; `src/farmbench/engine/covenant-markers.ts#withCovenantMarker`).

## Gaps
- **F-06-03 (High):** no code sets `HealthEpisodeState.endedYearIndex`/`endedDay`; `activeMaterialVectorEpisode` is the only reader and `appendMaterialVectorEpisode` the only writer (`src/farmbench/engine/livestock-movements.ts`). A herd that stays the same is blocked forever; a replacement herd is only blocked by the 14-day marker (`MATERIAL_VECTOR_MARKER_FRESH_DAYS`). There is no paid treatment or clearance action that ends the episode, so the gate is either permanent or bypassable, never recoverable.
- **F-06-05 (Medium):** honey storage age has no paid reset because it resets for free at day 1; a long-held lot cannot be distinguished from fresh honey.
- The deep-compaction carry (F-06-01) has a real rip recovery, but the disclosed annual carry is not part of the settlement it claims to feed.
