# Gate 06 — Observable and actionable

Storage and cold-chain alerts disclose cause, ids, deadline and an enabling tool before refusal.

- Grain status tool: `preSaleStorageRiskView`/`grainStorageRiskReadout` are exposed through
  `observability.ts:340` (`aerationEquilibriumMoisturePct` at `:258`). They publish moisture,
  wet hours/limit, mycotoxin index, silo heating risk, next-day spoilage, status and
  `sampleGradeSuspected` (`drying.ts:1309-1419`).
- Silo heating notice: `NOTICE-SILO-HEATING-...` with `realizedLossCents` and
  `enablingTool: 'manage_storage'` (`market-system.ts:586-595`).
- Observation slices surface the same readout (`observe-views-slices.ts:117,169`).
- Tank-dump / fish / flower observability readouts exist in `observe-alerts.ts`
  (`:1710`, `:1780`, `:2287`).

**Gap (see F-01):** the readout's `mycotoxinRiskIndex` is computed without the catalog
profile or DON context and at a default temperature, while the sale gate
(`effectiveGradeForLot`) applies both. The alert can therefore under-report the risk the
buyer will apply.

Verdict: **partial** (source-verified readouts; index parity gap).
