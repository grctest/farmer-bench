# Gate 07 — Recoverable at real cost

Recovery is a paid, bounded action that retains history.

| Action | Cost/effect | Evidence |
|---|---|---|
| Dry grain | `estimateDrying` fuel + `dryingCostCents`; shrink conserves dry matter; `dryingFeePaidCents` accumulates | source-verified `drying.ts:144-193`, `:479-499` |
| Aerate grain | `aerateGrainLot` approaches equilibrium moisture, `AERATION_MAX_AIRFLOW_HOURS_PER_CALL`; tool at `storage.ts:1233` | source-verified `drying.ts:281-282`, `:1712-1752` |
| Isolate a wet lot | `CO_STORAGE_ISOLATION_COST_CENTS` = 500, once-key `coStorageIsolationOnceKey` | source-verified `drying.ts:1082-1101` |
| Process / cleanout produce | `processHarvestLot` and postharvest Night | source-verified `postharvest.ts:676` |
| Cool / repair / clean bins | infrastructure-assets cooler gates | source-verified `infrastructure-assets.ts:409,1159` |

Repeat drying is idempotent for heat damage: a second safe pass carries the stamped share
without re-docking, and only a wetter batch may replace the stamp (`drying.ts:536-570`).
The engine-owned `MAX_DRYER_BUSHELS_PER_CALL` prevents an oversized single-call dry
(`drying.ts:64-65`, `:742-745`).

Verdict: **pass** (source-verified paid recovery and idempotency).
