# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Truck wear, receipt provenance, wet holding and bookings persist; spill and trailer-bed state cannot exist, and service resets wear.

## Survives (source-verified)

| State | Persistence |
|---|---|
| Received lot `L-<order.id>-ELEV` with moisture, test weight, grade, storage quality, DON/fusarium, bruise, variety, cleanout, harvest report, wet holding, origin structure, buyer id | Persisted in inventory |
| Source lot remaining quantity/value | Persisted after the split |
| `elevator.tickets` | Incremented once per receipt |
| `scheduled` delivery rows | Persisted; consumed at booking/completion |
| Truck `condition`, `engineHours`, `odometerKm`, `calibrationDays`, `fuelTankL` | Persisted |
| `outOfService`/`readyTick`/`repairResumeWorkOrderIds` | Persisted until elapsed/repaired |
| Repair/fire/leak once-keys | Persisted in the journal |

## Resets / gaps

- **Shared F1:** service restores condition 100 and clears downtime.
- **P5-01:** haul spill cannot persist because it cannot be created.
- **P5-02:** trailer beds are never registered, so carryover cannot persist or block.
- Freight posted at booking persists even if the haul is cancelled or refused on delivery (P5-03).

## Year-boundary assertion (730-day, source-derived)

Lot ids and quality stamps are immutable; wet-holding and storage-quality clocks use year/day ordinals; calibration ordinals are absolute; delivery bookings carry `dueYearIndex`. No silent reset of receivables, grade or truck state was found across the boundary.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
