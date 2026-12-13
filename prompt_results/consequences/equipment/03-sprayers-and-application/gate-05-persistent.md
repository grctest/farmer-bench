# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Residue, contamination, carryover, REI, storage and wear persist; residue does not reach any buyer, and service resets wear.

## Survives (source-verified)

| State | Persistence |
|---|---|
| Sprayer residue `residueProductId`/`residueMode`/logged day | Persisted on `sprayerHygiene.machines` until paid cleanout, legal rinsate or lay-up drain |
| Field/machine contamination maps | Persisted; per-machine isolation documented |
| `FieldState.herbicideCarryover`, `rei.untilTick/untilDay/untilYearIndex`, `plantBack*`, `sprayDamage`, `weedSeedbank`, per-product rates | Persisted across ticks; REI uses absolute tick + day/year |
| Storage records and expiry | Persisted; `storageEfficacyFactor` decays with age |
| Machine `calibrationDays`, `condition`, `engineHours`, `odometerKm` | Persisted; ordinals absolute |
| Pollinator notices | Persisted; valid 30 days by `pollinatorNoticeActive` |

## Resets / gaps

- **Shared F1:** 100 h / 500 km service restores condition 100 and clears
  `outOfService`.
- **P3-01:** residue persists in hygiene state but never reaches a crop-sale
  outlet, so its persistence has no buyer consequence.
- **P3-04:** an `uncleanOverride` spray overwrites the residue record with the
  new product/mode, erasing the evidence of the unclean changeover (only the
  probabilistic field debit may remain).
- **P3-06:** expiry is inferred from a lot-id substring plus a separate storage
  seam, not from a persisted expiry on the applied product lot.

## Year-boundary assertion (730-day, source-derived)

REI uses `untilYearIndex`; plant-back uses year+day; calibration ordinals are
absolute. Winter lay-up drains sprayer residue and stamps `sprayerLayUp` per
year. Contamination and storage records are not cleared by year rollover (only
bounded by record caps). No silent reset found.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
