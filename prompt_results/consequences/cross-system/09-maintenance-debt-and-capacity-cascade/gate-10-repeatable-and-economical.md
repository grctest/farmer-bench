# Gate 10 — Repeatable and economical

**Verdict: partial.**

The chain is deterministic from persisted state and seed-keyed RNG, but the maintenance economics are not honest, and a second season is only reachable if the deferred debt is actually paid.

| Field | Trace |
|---|---|
| Public tool/action and schema | all machinery tools; Night pass |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/machinery.ts#rollBreakdown` (seeded `machinery` stream), `#auctionRealisedGrossCents` (seeded `machinery.auction` stream); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler/Night caller | Night maintenance, cold exposure, lay-up, lease return, spill and tank-leak passes |
| Persisted state | all machinery, shop, ledger and accrual markers above |
| Observation/alert | service, grounding, fuel, cold, maintenance-deferred notices |
| Recovery action | service/repair/replace |
| Buyer/disposal gate | resale/auction/lien |
| Ledger/NAV settlement | balanced postings; annual deferred accrual cap |
| Exact source symbol | `src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`; `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` |
| Evidence class | source-verified |

## Findings

- **G10-1 (Medium, corrected in enhancement pass)** Deferred-upkeep accrual is
  documented as "realism_v1 only" in `finance-upkeep.ts` and the prompt's matrix,
  but `src/farmbench/engine/finance/obligations-night.ts:608-610` runs it
  unconditionally on every Night, immediately followed by
  `postUpkeepTimeWeightedAccrual`. Correction: the two postings do **not**
  double-count - `upkeep.ts:394-405` posts only `weighted - base`, explicitly
  subtracting the base accrual. The remaining gap is that the time-weighted leg
  has no per-tick marker and no annual cap, so a replayed Night can post it
  twice; the 53-week cap bounds only the first leg.
- **Economical:** support cost is real (service fee, parts, labour, downtime), but
  the flat-fee full restore (G3-1) makes neglect-then-service cheaper than honest
  upkeep, so the economic result is not trustworthy even though the technical
  plumbing is deterministic.
