# Stage 13 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day dry-bean year (seed, N at 40 lb/ac, lime, protection, fuel,
drying, freight, insurance, custom work) through graded sale, receivables, inventory and
NAV; check a second season on the rotation; check guard paths fail safely.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Catalog reference 2,000 lb/ac × 35 ¢ = ~$700/ac is illustrative only | source-verified | `dry_bean.json#yield_ceiling`, `#base_price` |
| Ledger postings are balanced and duplicate-safe | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`; order-id idempotency keys |
| NAV scoring | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Invariants enforced per tick | source-verified | `tick.ts:122`, `dispatcher.ts:1660` (`assertStateInvariants`) |
| Harvest summary persists (4-year retention) | source-verified | `harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState` |
| Rotation memory is 4 seasons and durable | source-verified | `field-history.ts#rotationAcceptance`; `crop-quality.ts#refinedRotationQualityFactor` |
| Guard paths: late planting void, wet harvest, overheated dryer, hot bin | source-verified (except hot-bin loss, F-01) | `timing-curves.ts#finalPlantingCoverage`; `elevator.ts#assertLotSaleable`; `drying.ts#cropHeatDamageShare`; `market-system.ts` (bypass) |
| Storage spoilage reaches NAV/ledger for dry beans | **source-verified gap** | `market-system.ts` early return (F-01) |

## Trace

- **Exposed / Reachable** — full tool surface for planting → harvest → storage → sale.
- **Executed** — deterministic systems run in `runTick`; ledger posts once per order.
- **Effective** — realised revenue is dominated by yield × moisture × grade ×
  grade/moisture docks, minus drying/freight/labour. Because stored dry-bean lots do not
  shrink or heat, the annual cost of wet storage is understated (F-01) and a hot bin can
  be "free".
- **Observable** — NAV and harvest summaries.
- **Settled and durable** — invariants hold; harvest summaries retain four years.
- **Repeatable** — a second season will re-read the 4-season history and the Sclerotinia
  host group; however, the missing storage loss means repeatability is untested for the
  spoilage path.

## Verdict

**Not verifiable for economics** (no fixed-seed 365-day runtime probe). Source shows the
storage-loss guard path does not fire for dry beans (F-01). Technical support is partial;
profitability cannot be inferred from the catalog reference.

## Post-implementation addendum (2027-01-01)

F-01 is fixed: the storage-spoilage loop now charges dry-bean `lb` lots, so the guard path
reaches NAV/ledger. Verdict: **Fully functional** for the technical path; the fixed-seed
365-day economic probe was not executed.
