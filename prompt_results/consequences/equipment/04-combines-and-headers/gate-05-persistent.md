# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Lot quality, wet holding, machine condition and settings persist; the tank seam is absent at baseline, and service resets wear.

## Survives (source-verified)

| State | Persistence |
|---|---|
| Grain lot moisture, test weight, grade, value, harvest report, sprout/DON/fusarium stamps, `combineLossApplied` | Persisted on the inventory lot |
| Wet-holding clock / `storageQuality` | Persisted; advanced by the Night holding pass |
| Machine `condition`, `engineHours`, `calibrationDays`, `combineSettings`, `configure` | Persisted; ordinals absolute |
| Header condition and `engineHours` (null → hours after first use) | Persisted |
| `outOfService`/`readyTick`/`workshopJobId`/`partsStatus` | Persisted until elapsed or repaired |
| Machine auctions/listings | Persisted until settled |

## Resets / gaps

- **Shared F1:** 100 h/500 km service restores condition 100 and clears downtime.
- **P4-01:** opening combine has no tank fields, so tank state cannot persist or constrain.
- **P4-04:** grain-path cleanout records are never created, so cleanout evidence cannot persist into a specialty lot.
- Grain tank counter is capped while the lot is not; a later unload cannot reach the excess (P4-02).

## Year-boundary assertion (730-day, source-derived)

Lot ids are `L-<order id>` and are immutable; storage-quality and wet-holding clocks use year/day ordinals; calibration ordinals are absolute; lay-up stamps are year-scoped. No silent regrade or reset was found in the harvest or machinery tick. Dryer/storage passes carry the lot forward.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
