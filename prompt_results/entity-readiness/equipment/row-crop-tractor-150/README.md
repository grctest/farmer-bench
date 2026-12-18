# The row-crop tractor (150 hp) (row_crop_tractor_150) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | acquisition, T2 power gate, attach/header switching, weather wear, 14 L/h burn and 250 L tank, refuelling buffers, 100 h/500 km service, breakdown/grounding, repair downtime and parts, lay-up, auction/settlement, calibration consequences, observation, ledger/NAV settlement and invariants are source-wired. A dead qualification seam, an unconditional Night lay-up pass and an over-discounted used-NAV basis are open. |
| Economic viability | Not established. A used unit paid at 3,675,000¢ is minted at a 1,522,500¢ resale basis (about 58.6% of the price vanishes at acquisition). No fixed-seed 365-day tractor-year was executed, so no profitability claim is made. |

One machine entity: `row_crop_tractor_150`, tier T2, 150 hp, 30 kph catalog rating, 14 L/h, 250 L tank, `transport_machine`; opening fleet condition 55 at 5,800 h with a 3,800,000¢ recorded resale. It powers 150-hp T1/T2 implements (chisel plow, field cultivator, 16-row planter, potato planter/harvester); a 200-hp T3 lifter is refused by the power gate. Catalog prices: 7,000,000¢ new, 3,675,000¢ used, 157,500¢/month lease, 7-day new/lease lead.

This is a **source-only, source-verified audit**. No `bun test`, no check chain, no live model provider and no fixed-seed dispatcher probe were run; runtime behavior was **not re-probed**. Findings: Critical 0, High 0, Medium 3, Low 2.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.

Back to top.
