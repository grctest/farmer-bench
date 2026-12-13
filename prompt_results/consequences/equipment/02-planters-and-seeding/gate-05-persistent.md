# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Stand, compaction and machine state persist; seed
contamination cannot persist (never written); wear is erased at service.

## Survives (source-verified)

| State | Persistence |
|---|---|
| `cropStand` population factor, seed quality, planting fitness, yield potential, planting day/year | Persisted on `FieldState`; consumed at harvest |
| `FieldState.compaction` | Persisted; later crop quality fold |
| `seedbedPrepared`, `seedbedQuality`, `seedbedYearIndex` | Year-stamped; bonus only when `seedbedYearIndex === currentYearIndex` |
| `plowRequiredNext` | Stamped after root crops; cleared only by a completed till pass |
| `MachineState.condition`, `engineHours`, `odometerKm`, `calibrationDays` | Persisted; calibration ordinals absolute |
| `inputMarketSeedConsumption.workOrderIds` | Persisted; prevents double consumption across retries |
| `effectData.seedSettled` | Persisted on the order |

## Does not persist / resets

- **Seed-lot contamination:** never created, so it cannot survive to a buyer
  (P2-01).
- **Planter fouling:** never written; no history record (P2-02).
- **Wear across service:** the 100 h/500 km service resets condition to 100
  (shared F1 / P2-06). At 10 km per field hour the distance clock fires every 50
  hours, so this is a routine, not an edge case.

## Year-boundary assertion (730-day, source-derived)

`cropStand` is annual and is removed at harvest or stand failure; compaction and
machine condition have no year-rollover reset found in `clock`/`scenario`. The
lay-up year stamps are compared to `clock.yearIndex`, so no phantom next-year
slot. Seed debt (unsettled orders) does not silently clear: `seedSettled` stays
on the order.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
