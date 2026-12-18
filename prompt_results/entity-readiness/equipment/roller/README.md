# The roller (`roller`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Broad source-wired support: catalog identity and prices, buy/lease/used gates, 75 hp + implement work-order binding, 6.1 m capacity, trafficability/mud/frost wear, fuel reserve, service/breakdown/repair, lay-up/cold start, crusting/emergence/residue effect, auction/NAV, and specific non-destructive rejection codes. All traced to live handlers, tick systems and ledger/NAV seams. |
| Economic viability | **Not established.** No fixed-seed dispatcher probe was performed (source-only audit). One source-verified economic defect remains open: a used purchase pays 367,500 c but mints a 152,250 c NAV basis (~59% instant NAV loss). No 365-day season was executed, so roller profitability is not claimed. |

One machine entity: `roller` / "Roller", T1 tractor-drawn implement, `roll`, 75 hp required, 6.1 m width, 0-day lead, absent from the opening fleet. The seedbed/crusting interaction is in scope only as rolling depends on it. No runtime probe was performed; dispatcher success paths are not claimed.

Evidence classes used: **source-verified** (current source/docs), **historical** (prior report, lead only). No **runtime-probed** or **committed-artifact** evidence was used to establish current status.

## Stage index (one document per prompt section-3 stage)

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md) | Partially functional |
| 3 | [Work enabled and compatibility](03-work-enabled-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-best-worst-field-conditions.md) | Fully functional |
| 5 | [Settings, calibration: best and worst](05-settings-calibration.md) | Fully functional (no fake roller calibration) |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-crop-enterprise-interaction.md) | Fully functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Fully functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit ledger.
- [verification.md](verification.md) — evidence classes, inspected sources, persona/scenario record, probes and limits.

Back to top.
