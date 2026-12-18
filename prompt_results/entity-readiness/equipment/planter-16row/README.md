# The 16-row planter (`planter_16row`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The catalog row, T2/150 hp gates, `plant` work order, 12.2 m / 9 ac/h capacity, 365-day calibration consequences, wear/service/breakdown, repair, lay-up, cold start, plant-to-stand settlement, compaction, auction and recovery are all source-wired to live consumers. Residual gaps are confined to the *leased* unit's missing calibration stamp, the no-till coulter option having no live agronomic consumer, the used-unit NAV basis and a missing explicit 9 ac/h seed buffer disclosure. |
| Economic viability | **Not established.** A used purchase mints roughly 1,413,750¢ of resale NAV against 3,412,500¢ cash paid; no fixed-seed 365-day run was executed (tests explicitly forbidden), and a single seed or a reference margin cannot prove entity profitability. |

One entity: `planter_16row` / "Planter (16-row)", a T2 tractor-drawn `plant` implement, `required_power_hp: 150`, `working_width_m: 12.2`, `acres_per_hour: 9`, `lead_time_days: 21`, absent from `starting_fleet`. All findings are **source-verified**; no dispatcher probe was run.

## Persona, seed and horizon

- Persona: an agent running one 365-day season to plant a large acreage profitably inside the optimum window with one 16-row planter, buying or leasing the T2 unit 21 days ahead, matching a 150 hp tractor, verifying options, keeping calibration current, respecting trafficability/no-till gates, servicing/repairing, laying up in winter and disposing at auction.
- Framing only (no runtime probe): fixed seed `planter16-audit-2026`, ruleset `standard`, opening scenario `standard`, horizon 365 crop days / four phases per day. This seed was **not** executed; every dynamic claim is marked "not re-probed".
- Operator authorization for a fixed-seed dispatcher probe was not given, so runtime behavior was not re-probed (per hard constraint).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regressions, plus **Resolved since prior audit**.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Counts: **Critical 0, High 0, Medium 3, Low 1**. No finding claims runtime success.
