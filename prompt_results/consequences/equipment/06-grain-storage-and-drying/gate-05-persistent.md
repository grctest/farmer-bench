# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Moisture, grade, wet clocks, prep stamps, failed flags and losses persist; the dust refusal persists irreversibly because its reset is unreachable.

## Survives (source-verified)

| State | Persistence |
|---|---|
| Lot moisture, quantity, value, grade, `wetHoldingHours`/limit, grain temperature/humidity, storageQuality, co-storage risk indexes | Persisted on inventory lots |
| Structure condition, `stormDamagePct`, `cause`, infrastructure link | Persisted |
| Infra asset condition, `failed`, due stamps, `lastDustSweep*` | Persisted |
| Bin prep stamp (year/day), pest population/baited stamp | Persisted |
| Drying batches and once-keys | Persisted in `dryingBatches` and the journal |
| Aeration metadata and equilibrium target | Persisted on the lot |

## Resets / gaps

- **P6-01:** dust load has no public reset; a refused bin remains refused across years.
- **P6-02:** a persisted dryer at condition 0/out-of-service has no service action.
- Drying is a bounded paid reset of moisture and storage-loss share.
- Prep freshness expires (180 days) rather than resetting silently.

## Year-boundary assertion (730-day, source-derived)

Wet clocks, grade, prep/inspection stamps, failed flags, pest population, dust load and co-storage indexes are ordinary persisted fields; no year-rollover reset was found. Receipts and losses live in the journal. Carryover lots keep the same truth into the next crop year.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
