# The mechanical weeder (`mechanical_weeder`) — entity readiness audit

**Overall verdict: Partially functional.**

| Result | Summary |
|---|---|
| Technical support | Substantial: catalog identity, cash/lease/used acquisition, `weed` work-order binding, weather/condition wear, fuel reserve, service/breakdown, repair paths, lay-up/cold-start, seedbank + resistance consequences, resale/auction and NAV are all source-wired through live callers. Gaps: no weeder-applicable calibration (stage 5) and no explicit implement double-booking rejection code (stage 3). |
| Economic viability | **Not established.** No fixed-seed 365-day run was performed (operator forbids tests and runtime probes). The used unit is minted at ≈195,750¢ NAV against a 472,500¢ price (**MW-USED-NAV**), so a concrete economic caveat exists; reference-year profitability on other seeds does not prove weeder profitability. |

One machine entity: `mechanical_weeder`, T1 tractor-mounted weeder, sole operation `weed`, 75 hp required, 6.1 m, 0-day lead, cash 900,000¢ / used 472,500¢ / lease 20,250¢ per month, absent from the opening fleet. Weed seedbank, resistance treadmill, a compatible tractor, an operator, fuel and a field are in scope only as weeding depends on them; the row hoe, sprayers, planters, livestock and other enterprises are out of scope except at shared gates.

**Recorded run frame (not executed):** seed `'MW-AUDIT-7'`, ruleset `standard`, opening scenario = default 365-day full-season opening, horizon 365 days / 4 phases / 1,460 ticks. **No runtime probe was performed**; the prompt's optional fixed-seed dispatcher probe was skipped under the operator's hard constraint. Every dynamic path is marked not re-probed; claims are **source-verified**, **committed-artifact** or **historical** only.

**Findings:** Medium 2, Low 2 (Critical 0, High 0). Prior-audit items confirmed resolved are listed in `findings-and-fixes.md`.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md) | Fully functional (economic caveat) |
| 3 | [Work enabled and compatibility](03-work-enabled-compatibility.md) | Fully functional (Low code gap) |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration](05-settings-calibration.md) | **Partially functional** |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-enterprise-interaction.md) | Fully functional (derived-resistance note) |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Fully functional (same caveat) |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | **Not verifiable** |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired positive/negative regression scenarios, plus the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top.
