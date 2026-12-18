# The 8-row planter (`planter_8row`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Catalog identity, zero-day acquisition, 75 hp/power gating, 6.1 m / 5 ac/h capacity, seed/trafficability gates, whole-field plant-to-stand, calibration, wear, service, repair, lay-up, cold-exposure cap, auction and recovery are source-wired and consistent. One High core-loop defect: the default opening fields are zoned, and the zoned plant completion path skips the whole-field completion that applies planter calibration, precision-meter and implement-weight consequences to stands/soil. |
| Economic viability | Not established. No fixed-seed 365-day run was executed. Source arithmetic shows a used unit bought at 945,000¢ is minted at about 391,500¢ NAV (USED-BASIS); profitability of this entity is unproven. |

## Scope and evidence basis

One machine entity only: `planter_8row`, display name `Planter (8-row)`, T1 tractor-drawn planter, operation `plant`, 75 hp required, 6.1 m working width, 5 ac/h, 0-day lead, full price 1,800,000¢ / used 945,000¢ / lease 40,500¢ per month. The opening-fleet unit is condition 65 with a 1,000,000¢ resale anchor. Tractor, seed, field, operator and crop stand are in scope only where planting depends on them.

- **Ruleset / opening / horizon inspected (static only):** canonical `standard` opening (`buildStartingState`, condition-65 starting fleet), `SPATIAL_DEFAULTS` with zones and grid enabled and two opening strip zones per field, 365-day / 1,460-tick horizon. No seed was executed.
- **Fixed seed:** none executed. Runtime behavior was **not re-probed** (no dispatcher probe was authorized and the operator forbids tests). All conclusions are source-verified static wiring or source arithmetic; nothing claims a seeded dispatcher path succeeded.
- **Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior report and prompt notes).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise it serves](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | PL8-ZONE-CAL |
| Medium | 3 | PL8-USED-NAV, PL8-NEW-CAL-DEBT, PL8-IMPL-WEIGHT-RATE |
| Low | 1 | PL8-CAL-REPEAT |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes and paired regression scenarios, including *Resolved since prior audit*.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.
