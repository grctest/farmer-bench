# The row hoe (`row_hoe`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Conclusion |
|---|---|
| Technical support | **Partially functional at source level.** The one `row_hoe` catalog row, cash/lease acquisition, `weed` work orders, tractor/operator/guidance binding, field-wear/fuel math, service/breakdown, repair, lay-up/cold-start, weed reduction, resale/auction and invariants are all live, caller-proof and single-sourced. Two gates remain partial: row-spacing/canopy refusal exists only in the explicit activation tool (the scheduler/booking path still dispatches such passes and books after-the-fact injury), and a hoe pass stamps mechanical weed resistance but does not relieve persisted chemical resistance. |
| Economic viability | **Not established.** No fixed-seed 365-day dispatcher run was executed (runtime behavior not re-probed). Source arithmetic shows a used `row_hoe` bought for 210,000¢ is minted with a 87,000¢ balance-sheet NAV (≈58.6% instantaneous NAV drop), and the published weed-pass charge and diesel/wear/service costs are live but were not reconciled against a seeded season. |

One machine entity: `row_hoe`, a T1 tractor-drawn `weeder`, single capability `weed`, 75 hp required, 6.1 m, 0-day lead, absent from the opening fleet, and a genuinely cheaper distinct sibling of `mechanical_weeder` (400,000¢ vs 900,000¢ new). No duplicate ID, no alias registration, and no fake calibration interval.

**No runtime probe was performed.** This is a source-first audit and never claims that a seeded dispatcher path succeeds. All dynamic conclusions are labelled `source-verified` or `committed-artifact`; earlier report statements are `historical` leads only.

## Persona and evidence frame

- **Seed:** `row-hoe-audit-seed-2026` (notional fixed seed recorded for the persona; **not** executed).
- **Ruleset:** `realism_v1` (`src/farmbench/engine/run-config.ts#rulesetId`).
- **Opening scenario:** standard 365-day farm, no `row_hoe` in the opening fleet; the agent buys or leases one and runs inter-row weed passes on a row crop.
- **Horizon:** 365 days / 1,460 phase ticks / four phases per day.
- Runtime behavior was **not re-probed** at the operator's instruction (no dispatcher probe, no `bun test`, no live model provider).

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | RH-USED-NAV, HOE-01, WEED-01 |
| Low | 1 | RH-DRY-ENABLER |

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md) | Partially functional |
| 3 | [Work enabled and compatibility](03-work-enabled-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings, calibration: best and worst](05-settings-calibration.md) | Fully functional |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-crop-enterprise-interaction.md) | Partially functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Fully functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked open findings, exact file/symbol fixes, paired regression scenarios, and the resolved-since-prior-audit ledger.
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none) and limits.
