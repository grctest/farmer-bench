# The field cultivator (15 ft) (`field_cultivator_15ft`) — entity readiness audit

**Overall verdict: Partially functional** (source-verified; no runtime probe)

| Result | Summary |
|---|---|
| Technical support | Supported. The 15 ft cultivator is a single catalog tillage T1 implement (`till`, 150 hp, 4.6 m, 0-day lead) with a live buy/lease/acquire path, a catalog-driven horsepower/capability/configure gate, a no-till and trafficability refusal at work-order creation, a validated depth/pass seam whose `tillPassQuality`/`tillWeedMultiplier` write persisted seedbed, weed-seedbank, residue and compaction state, live fuel/wear/service/breakdown/repair/lay-up/cold-start/calibration seams, and auction/resale/NAV settlement with once-keyed postings and post-invoke invariants. |
| Economic viability | Not established. A used cultivator costs 630,000¢ but mints ~261,000¢ NAV (condition 58, 2,000 h, 25% appraisal haircut) — a ~58.6% instant NAV drag with no sale outlet that recovers the price (FC-USED-NAV, Medium, still open). No fixed-seed 365-day cultivation year was executed, so entity profitability is not claimed. |

One machine entity: `field_cultivator_15ft`, display name "Field cultivator (15 ft)", tractor-mounted tillage T1 implement, `till` capability, `required_power_hp: 150`, `working_width_m: 4.6`, `lead_time_days: 0`, `fuel_capacity_l: null` (tractor-drawn). Opening fleet row: condition 60, `engine_hours: null`, `resale_value_cents: 600000` (source-verified from `src/farmbench/catalog/data/equipment.json`).

**Audit context (recorded, no runtime probe):** notional fixed seed `farmbench`; ruleset `standard`; opening scenario = the default opening farm whose fleet includes `field_cultivator_15ft` (condition 60, 600,000¢ anchor) and a ≥150 hp tractor; horizon = 365 days × 4 phases (1,460 ticks). Catalog/engine constants cited are seed-independent arithmetic. **No dispatcher path, work-order run or 365-day simulation was re-probed** — every dynamic claim is labelled source-verified or committed-artifact, never runtime-probed.

**Findings by severity:** Critical 0 · High 0 · Medium 1 · Low 0. See [findings-and-fixes.md](findings-and-fixes.md). Three prior findings and six earlier cross-cutting notes are resolved in current source; see the "Resolved since prior audit" subsection of that file.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional (with Medium economic caveat FC-USED-NAV) |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional (FC-USED-NAV) |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regressions, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top.
