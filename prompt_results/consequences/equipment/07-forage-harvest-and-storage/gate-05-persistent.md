# Gate 5 — Persistent

**Gate verdict: PARTIAL.** Forage lots, moisture/grade, combustion risk, tests, cover days and wear persist; fouling/spill cannot, and service resets wear.

## Survives (source-verified)

| State | Persistence |
|---|---|
| Windrow record (moisture, quality, rain hits, status, cut day/year) | Persisted in `forage.fields` until baled |
| Forage lot (kg, value/kg, moisture, quality, combustion risk, unsaleable, tested RFV) | Persisted in `forage.lots` and mirrored on the inventory lot |
| Test records and RFV revaluation | Persisted; `testedRfv` on the lot |
| Feed budget | Persisted in `forage.budget` |
| Pasture acres / standing forage | Persisted on the field |
| Field cover/intercrop legacy, weed seedbank | Persisted across years |
| Machine condition/hours/calibration | Persisted |
| Combustion losses | Removed from inventory and posted to the journal |

## Resets / gaps

- **Shared F1:** service restores machine condition to 100 and clears downtime.
- **P7-01:** baler settlement reads the tractor's `calibrationDays`/condition, so the baler's own history does not determine the bale.
- **P7-04:** combustion-risk structure cleanup is unreachable.
- **P7-05:** machine spill cannot persist.

## Year-boundary assertion (730-day, source-derived)

Forage lots, moisture/grade, combustion risk, tests, budget and pasture state have no year-rollover reset found; storage rot and combustion continue into the next year. Cover/intercrop failure remains on the field. Prep/inspection and calibration ordinals are absolute.

## Evidence

Source-verified. 730-day execution: **not re-probed**.
