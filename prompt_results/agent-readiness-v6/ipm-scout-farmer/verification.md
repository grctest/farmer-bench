# Verification - IPM threshold scout

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read scouting.ts` | fee 1,500¢ + 25¢/acre, owner hours 0.5..4, history cap 12, noise profiles, bounded append |
| `read field-work.ts:690-1065` | free walk: no cash/hours, zone override, sequence-bumped id, field history write, threshold treatment |
| `read info-economy.ts:600-780` | paid visit: cash + owner hours, sensor/subscription noise, record and treatment, `get_scouting_history` |
| `read field-work-advisory.ts:100-290` | `pestEpidemiologyAdvice`: persisted infection preferred, degree-days, wetness, forecast, economic threshold |
| `grep pestDegreeDayPressure/pestAdvisoryPressure` | callers `observe-alerts.ts:2073`, `observe-views.ts:2715`, `field-work-advisory.ts:232`, `pests.ts:936` |
| `grep infectionPressure writers` | `crop-zones.ts:1944-1969` → `agronomy.ts:1934-1935` |
| `read pests.ts:540-1050` | profile selection, sclerotinia pressure, alerts, degree-day/infection pressure, treatment decision, settlement economics |
| `read field-work-resistance.ts` | 45-day freshness, scout-required, below-threshold, resistance 0.9 |
| `grep sprayThresholdBlock` | sole caller `field-work.ts:417` |
| `read agronomy.ts:520-760` | `fieldMoaResistance` multi-year rebuild, mechanical relief |
| `grep projectResistanceTrajectory` | definition only (`pests.ts:1192`); documented hypothetical (`lat.md/precision-agronomy.md:53`) |
| `read beneficials.ts` | compatibility, cap, unique ids, ledger, suppression floor, expiry |
| `read crop-operations.ts:1080-1130` | REI stamp and broad-spectrum insecticide removing active releases |

## What was not verified

- Registry/schema/dispatcher parity for `scout_field`, `scout_field_visit`, `spray_field`, `release_beneficials`, `start_work_order`.
- Line-by-line completion settlement of a spray (inventory, fuel, labour).
- Weed-tool completion charges and seedbank mutation magnitudes.
- Any 365-day run, threshold-discipline arm or control arm.

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 0 High, 2 Medium (IPM-01, IPM-02), 3 Low (IPM-03, IPM-04, IPM-05).
- H-40-1: not reproducible as stated.
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
