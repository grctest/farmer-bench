# Verification

Method, evidence and limits for the cold-start machinery audit.

## Method

- Read-only inspection of `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, dispatcher probe, test suite, check chain or model provider (batch rules). Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| CS-01 | source-verified | yes - `lifecycle-drivers-environmental.ts:1950-2012,2045-2100,1027-1033` |
| CS-02 | source-verified | yes - `machinery.ts:1654-1700`; `machinery-system.ts:379-385` |
| CS-03 | source-verified | yes - `machinery-system.ts:454-456`; `machinery.ts:206` |
| CS-04 | source-verified | yes - `machine-capability.ts:262-291`; `machinery-system.ts:379-385,2606-2620` |
| CS-05 | source-verified | yes - `machinery-system.ts:506,531,2680-2687`; `registry/machinery.ts:655-848` |
| CS-06 | source-verified | yes - `machinery-system.ts:283-310,331` |
| CS-07 | source-verified | yes - `machinery.ts:1589-1602` |
| CS-08 | source-verified | yes - `machinery.ts:1654-1674` |
| CS-09 | source-verified | yes - `machinery-logistics.ts:831-1030,1567`; no warming tool in the registry |

## Checks that pass

- Freezing is detected from weather with a calendar fallback (`src/farmbench/engine/machinery.ts:1589-1596`).
- Summer diesel carries a 25% start upset, winter diesel zero (`machinery.ts:1654-1662`).
- The upset is added into the Night breakdown probability with a 0.6 cap (`machinery.ts:362-380`; `machinery-system.ts:379-385,492`).
- A cold pass applies the 4-vs-0.5 wear factor through the real condition/resale write (`machinery-system.ts:454-456`; `machinery.ts:301-330`).
- Overnight cold-soak removes condition and resale, once per machine per day, exempting laid-up machines (`machinery-system.ts:2606-2690`).
- Winter-grade refuel and lay-up are real state mutations (`src/farmbench/tools/registry/machinery-logistics.ts:831-1030,1567`).
- The activation gate refuses cold work with summer diesel (`machine-capability.ts:262-291`).

## Not verified

- Any 365-day cold-start run (none exists - CS-01).
- The breakdown rate or condition loss on a given seed.
- Whether a shed structure is present in the standard opening for lay-up cover.
- The exact wear points on a real pass (hours-dependent and capped).

## How to re-verify after fixes

1. Seed 1: refuel a machine with winter grade, confirm `winterDiesel` and zero `coldStartRiskPct`; work a frozen day and compare condition loss with a warm day at the same hours.
2. Force a field order with `trafficOverride` on frozen ground and check the status `appliedWearMultiplier`.
3. Run the two cold-start arms for 365 days and assert the NAV gap once the driver is real.
