# The chisel plow (12 ft) (chisel_plow_12ft) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Source-wired end to end: catalog identity and zero-day acquisition, 150 hp/attach gate, till-capability binding, trafficability/frozen gates, depth + pass + deep-rip settlement into residue/compaction/seedbed/failed-stand state, wear/calibration/fuel, service/repair/lay-up/cold-start, auction/resale and once-keyed ledger settlement. Two live guard gaps remain: the no-till refusal is enforced only at booking, and the Night auto-lay-up path posts 8,500¢ without the cash guard the public tool enforces. |
| Economic viability | Not verifiable from a source-only audit: no fixed-seed 365-day dispatcher run was executed. Source arithmetic shows a used purchase mints at ~304,500¢ NAV against its 735,000¢ price (the USED-BASIS caveat), and a reference-year margin does not prove this implement profitable. |

One machine entity: `chisel_plow_12ft`, T1 tractor-drawn tillage implement, `till`, 150 hp required, 3.7 m, 0-day lead; opening fleet condition 60 with a 600,000¢ resale anchor. Tractor, field, weather, operator and buyer are in scope only as tillage depends on them. **No runtime probe was performed** and no fixed-seed dispatcher run was executed; every dynamic claim is labelled source-verified, committed-artifact or historical, never runtime-probed.

**Findings:** Critical 0, High 0, Medium 2, Low 2.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired positive/negative regressions, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none) and limits.

Back to top.
