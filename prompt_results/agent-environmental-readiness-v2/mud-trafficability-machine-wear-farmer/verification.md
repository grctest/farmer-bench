# Verification

Method, evidence and limits for the mud-trafficability machine-wear audit.

## Method

- Read-only inspection of `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, dispatcher probe, test suite, check chain or model provider (batch rules). Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| MT-01 | source-verified | yes - `agronomy.ts:1425-1445,1534`; `scheduler/index.ts:626-632`; `tick.ts:33-50` |
| MT-02 | source-verified | yes - `machinery-system.ts:300-310,331` |
| MT-03 | source-verified | yes - `registry-work-orders.ts:653-657`; `field-work.ts:195`; `scheduler/index.ts:628`; `machinery-system.ts:300-310` |
| MT-04 | source-verified | yes - `scheduler/index.ts:2053-2130,2467-2500`; `machinery-system.ts:370-378,454-456` |
| MT-05 | source-verified | yes - `machinery-system.ts:175-200`; `machinery.ts:229-232`; `soil.ts:402-410,464-474` |
| MT-06 | source-verified | yes - `lifecycle-drivers-environmental.ts:1052-1058,442-456,277-281,771-772` |
| MT-07 | source-verified | yes - `work-windows.ts:189-200` |
| MT-08 | source-verified | yes - `machinery.ts:301-330`; `registry/machinery.ts:655-848` |

## Checks that pass

- Live-soil trafficability with `frozen`/`saturated` reasons and published thresholds (`src/farmbench/engine/soil.ts:402-410,464-474`).
- Work windows close for harvest/outdoor on trafficability, and every operation maps to a window class (`src/farmbench/engine/work-windows.ts:189-350`).
- Order creation reads live soil (`src/farmbench/tools/registry-work-orders.ts:653-657`).
- The frozen Night pause reads live soil (`src/farmbench/engine/machinery-system.ts:300-310`).
- Terrain wear multipliers and fuel uplift are real and priced (`src/farmbench/engine/machinery.ts:190-260`; `machinery-system.ts:892-942`).
- Wear writes condition and resale; breakdown hazard rises with wear (`machinery.ts:301-352`).

## Not verified

- Any 365-day mud/trafficability run (none exists - MT-06).
- The realized wear, fuel, delay and NAV difference between patient and forced scheduling.
- The water-fraction values a real field reaches across the season.
- Whether the standard opening fleet has enough capacity for the scheduler to dispatch at all on a saturated day.

## How to re-verify after fixes

1. Seed 1: drive a field to WFPS 0.8 between ticks, then attempt dispatch and harvest booking in one phase; both must refuse with `saturated`.
2. Compare the `repairs` cash and condition loss for a muddy non-forced pass.
3. Run a paired 365-day driver (trafficable-only vs forced) and compare NAV.
