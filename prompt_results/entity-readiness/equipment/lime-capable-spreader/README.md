# The lime-capable spreader (`lime_capable_spreader`) — entity-readiness audit

**Overall verdict: Partially functional**

This is a **source-only, source-verified** audit of the current codebase. No test command, no fixed-seed dispatcher probe and no live model provider was used. Dynamic outcomes are therefore labelled *not re-probed*; static registration, wiring and arithmetic are labelled *source-verified*; catalog rows are *committed-artifact*; prior-audit IDs are *historical*.

| Result | Summary |
|---|---|
| **Technical support** | Mostly source-wired end to end: one catalog entry with the exact literals; seven-day lead and price triplet disclosed pre-purchase and enforced at buy/lease; kit + `fertilize` capability gate at booking and at dispatch; pH/inventory/tractor/operator gates; wear, service, breakdown, repair, lay-up, cold-soak, auction/NAV, observation and invariants all have live callers. Gaps: 400 kg hopper is a load-count stamp rather than a per-pass cap; lime sufficiency and staleness are warnings, not booking gates; the default (auto-bind) `apply_lime` booking cannot bind a tractor + spreader and is mislabelled `phase_capacity` when it queues. |
| **Economic viability** | **Not established.** No fixed-seed 365-day run was executed. Source arithmetic shows a used unit bought at 1,260,000¢ is minted into NAV at ~522,000¢ (~59% below price), and a single profitable seed is not claimed. |

**Persona adopted:** standard ruleset, fixed seed 3 (a reference-profitable seed used only as a naming anchor, **not** as profitability evidence), default opening 365-day crop-year farm with an acidic silt-loam field and the opening `utility_tractor_75` (75 hp) in the fleet; the spreader is **not** in `starting_fleet`; horizon = 365 days / 4 phases per day (1,460 ticks). The agent plans around the 7-day acquisition lead, buys or leases the 12.2 m spreader with the `lime_spreader_kit`, checks tractor/operator, books tonnage against a soil-test recommendation, respects trafficability and staleness, services, repairs, lays up and finally keeps/relists/auctions the machine.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition — cash, lease, lead time and used condition](02-acquisition-cash-lease-lead-used.md) | Fully functional |
| 3 | [Factory option and compatibility](03-factory-option-compatibility.md) | Partially functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration](05-settings-calibration.md) | Fully functional |
| 6 | [Operation, capacity, buffers and refuelling](06-operation-capacity-refuel.md) | Partially functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Crop and enterprise interaction](10-crop-enterprise-interaction.md) | Partially functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Partially functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and **Resolved since prior audit**.
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none) and limits.

## Findings at a glance

- Medium 4 · Low 1 · Critical 0 · High 0.
- Top findings: LM-USED-NAV (used NAV mint 59% below price), LIME-01 hopper load count is not a tonnage cap, LIME-02 sufficiency/staleness are advisory, plus a new auto-bind reachability gap for default `apply_lime` bookings.

Back to top: [README](README.md).
