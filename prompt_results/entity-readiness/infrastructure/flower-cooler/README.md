# The flower cooler (flower_cooler) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Kind registration, build path, bunch capacity and the COOLER_FULL gate, temperature/RH-driven nightly bunch decay, grade-to-price settlement, the florist enabling gate, daily operating cost, condition/repair/weather, NAV and resale are source-wired; setpoints are engine-fixed and operating cost posts regardless of cooler usability. |
| Economic viability | Not established: construction, energy and repair cost was never reconciled against grade preservation and avoided spoilage (F-C6). |

One cold-storage asset: `flower_cooler`, a bunch-denominated structure with nightly decay and florist sale gating. Flower fields, the cutter, the cutting crew and the florist buyer are in scope only where cold storage depends on them. 13 prompt stages, one document each. No runtime probe was performed.

No runtime probe was performed: this is a source-first audit and never claims that a dispatcher path succeeds. Findings: Low 2.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Construction: cash, lead and placement](02-construction.md) | Fully functional |
| 3 | [Capacity in bunches and the entry gate](03-capacity-entry-gate.md) | Fully functional |
| 4 | [Holding temperature and relative humidity](04-holding-setpoints.md) | Partially functional |
| 5 | [Nightly decay and grade/spoilage](05-nightly-decay.md) | Fully functional |
| 6 | [Decay-to-price](06-decay-to-price.md) | Fully functional |
| 7 | [Inspection, failure, repair and weather](07-inspection-failure-repair.md) | Fully functional |
| 8 | [The cooler as an enabling tool](08-enabling-tool.md) | Fully functional |
| 9 | [Operating cost and labour](09-operating-cost-labour.md) | Partially functional |
| 10 | [Observation and recovery](10-observation-recovery.md) | Fully functional |
| 11 | [Resale and NAV](11-resale-nav.md) | Fully functional |
| 12 | [Failure modes and recovery](12-failure-modes.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.


