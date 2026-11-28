# Entity readiness audit — Utility tractor (75 hp) (`equipment/utility-tractor-75`)

## Overall verdict

**Fully functional.** Technical support: **Fully functional** on current source across all seven gates; two Low findings are documented (one citation drift, one partially mitigated planning-default nuance). Economic viability: **Not established** — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.

## Persona and evidence basis

Persona: acquire and run `utility_tractor_75` (T1, 75 hp) through a 365-day `standard` season with T1 implements and grain handling; choose new 2,800,000¢ / used 1,470,000¢ / lease 63,000¢, keep the 70 L tank topped, service every 100 h or 500 km, lay up for winter, resell. Seed not probed. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior packs).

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

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/status/repair/refuel tools registered once, provider-visible |
| Reachable | Pass | catalog load, used mint, tier/cash/delivery gates are state-derived |
| Executed | Pass | dispatcher → tool → engine; work-order binding and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate persisted state |
| Observable and recoverable | Pass | status, alerts and specific enabling-tool codes |
| Settled and durable | Pass | ledger, NAV and invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season probed |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` is cited at `fuel-pricing.ts` but implemented at `machinery.ts:1152`.
- **F-EQ-03 [Low, partially resolved]** Tractor catalog travel rating reaches switch-trip math only; field-work plans now derive implement/header catalog speed, with a 6 kph fallback.

## Now-fixed items

- **F-EQ-02 (prior Medium/Low): stale `applyMachineOdometer` doc claim RESOLVED.** `lat.md/machinery-labor.md:61` now correctly states the odometer writer runs in `createMachinerySystem`'s unconditional night pass in every ruleset and that `recordMachineDistanceKm` is the realism-only writer; current source matches (`engine/machinery-system.ts:520-529`).
- Prior claims of caller-controlled prices, double NAV on repair, unwired lay-up and missing auction fees were re-checked and are absent in current source.
