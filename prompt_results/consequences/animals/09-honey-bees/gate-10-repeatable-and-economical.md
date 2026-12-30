# Gate 10 — Repeatable and economical

## Verdict

**Partially functional.** A second colony/season cycle runs through the same paths with deterministic seeded streams and bounded state; guard paths fail safely. The economics are incomplete without paid pollination income (F-01) and with the oversupply/grade leak (F-02/F-03).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` full action set; `sell_product`; `manage_sprayer`; `end_day`/`end_phase` to roll the clock. |
| Registration / availability | `manage_bees` unconditional; `sell_product` via `hasDomain('apiary')` (F-14). |
| Handler | `manageBeesCore`; `createApiarySystem`; `sellLivestockProduct`. |
| Engine mutation | Seeded `uniform` streams (`apiary`, `spray_drift`, `winter_loss`, `queen_failure`, `pollination-bid`) keyed by year/day/colony; no unbounded arrays (chainAudit 64, apiarySeams 40, hiveMovePlans 32, contracts retained `HARVEST_SUMMARY_RETENTION_YEARS`). |
| Scheduler / Night caller | `createApiarySystem`; year rollover via `advancePhase` (no state reset); day 365/ nectar start day night branches. |
| Persisted state | All colony/contract/ledger state persists across years; `apiaryColonyHighWater` monotonic; `winterLossAppliedYearIndex` per year. |
| Observation / alert | `get_apiary_quality`, `apiaryAlerts`, `apiaryStorageAlerts`, `get_bee_treatment_guard`. |
| Recovery action | All bounded; repeated cycles available; `SPLIT_RECOVERY_DAYS` and `requeened` blocks prevent churn. |
| Buyer / disposal gate | Each cycle re-derives standing from contracts/residue history; `apiarySaleBlocked` etc. |
| Ledger / NAV settlement | Ledger append-only, balanced; `computeNav` recomputes from live `valueCents`. |
| Exact source symbols | `bees.ts#createApiarySystem`, `#allocateColonyId`; `bees-winter-storage.ts#settleApiaryWinterAndStorage`; `apiary-quality.ts#apiaryStorageQuality`; `scoring.ts#computeNav`. |
| Evidence class | `source-verified`. No runtime probe; no seed-2/3 replay was executed. |

## Cost / benefit summary (source-derived)

- Establish: 25000c cash, apiary debit 25000, health 80, pop 20000 → colony value 20000 (NAV weighted 17000). Immediate book/NAV spread of 5000.
- Annual honey: `daily_nectar_flow_kg` 0.08 × 184 nectar days × (health/100) × (pop/10000) ≈ 22 kg (48 lb) at 100% health/pop per hive before bloom/dearth factors → within `surplusHoneyLbPerHivePerYear` band 55-75 only with bonus/bloom (1.25).
- Pollination: fee per hive ~7750c (`pollinationOfferFeeCentsPerHive` ±10% around calibrated midpoint), but the `rent-out` cash leg is unreachable (F-01); internal pollination still earns crop benefit through `pollinationFactor`.
- Winter: 27.2 kg ration per hive; unfed deficit drives shortfall health and up to 0.9 winter-loss probability.
- Report guard paths: `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`, `LABEL_VIOLATION`, `WORKER_UNAVAILABLE`, `STAND_PLAN_REQUIRED`, `POLLINATION_WINDOW_ELAPSED`, `UNKNOWN_ID` all fail safely without mutating state.
