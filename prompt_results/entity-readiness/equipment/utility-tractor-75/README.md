# Entity readiness audit — Utility tractor (75 hp) (`equipment/utility-tractor-75`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** Fully functional across all seven gates on current source. Catalog identity, all three prices, 0-day lead, used mint, T1 implements, trafficability/mud/frost wear, fuel, calibration, service/breakdown, repair, lay-up, cold start, resale/auction/NAV, observation and invariants are live and state-derived. Two Low findings remain (one citation drift, one partially resolved travel-speed nuance).
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `acquire and run utility_tractor_75 with T1 implements and grain handling`; horizon `365 days + second season (not run)`. Opening fleet carries this tractor at condition 65 / 3,200 h / 1,800,000¢ resale (`equipment.json:995-998`).
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-EQ-01 | Low | open | `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152` |
| F-EQ-03 | Low | open (partially resolved) | Catalog travel rating reaches switch-trip math only; field plans use implement/header catalog speed with 6 kph fallback |

## Now-fixed items

- **F-EQ-02 (prior Medium/Low) — stale `applyMachineOdometer` doc claim: RESOLVED.** `lat.md/machinery-labor.md:61` now correctly states the odometer writer runs in `createMachinerySystem`'s unconditional night pass in every ruleset, with `recordMachineDistanceKm` the realism-only writer; current source matches (`machinery-system.ts:525,1501`). Source-verified.
- Prior caller-controlled-price, double-NAV-on-repair, unwired-lay-up and missing-auction-fee claims re-checked and absent on current source.

## Stage index

1. [Stage 1 — Identity, catalog and acquisition](stage-1-identity-catalog-acquisition.md)
2. [Stage 2 — Work enabled and compatibility](stage-2-work-enabled-compatibility.md)
3. [Stage 3 — Field conditions](stage-3-field-conditions.md)
4. [Stage 4 — Settings and calibration](stage-4-settings-calibration.md)
5. [Stage 5 — Operation, capacity and refuelling](stage-5-operation-capacity-refuelling.md)
6. [Stage 6 — Wear, service and breakdown](stage-6-wear-service-breakdown.md)
7. [Stage 7 — Repair and parts](stage-7-repair-parts.md)
8. [Stage 8 — Winter lay-up and cold start](stage-8-winter-layup-cold-start.md)
9. [Stage 9 — Enterprise interaction](stage-9-enterprise-interaction.md)
10. [Stage 10 — Resale, auction and NAV](stage-10-resale-auction-nav.md)
11. [Stage 11 — Failure modes and recovery](stage-11-failure-modes-recovery.md)
12. [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | machinery/status/repair/refuel tools registered once, provider-visible |
| Reachable | Pass | catalog load, used mint, tier/cash/delivery gates state-derived |
| Executed | Pass | dispatcher → tool → engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate persisted state |
| Observable and recoverable | Pass | status, alerts and specific enabling-tool codes |
| Settled and durable | Pass | ledger, NAV and invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season probed |
