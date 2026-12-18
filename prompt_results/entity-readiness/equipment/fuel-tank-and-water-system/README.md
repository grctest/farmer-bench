# The fuel-tank-and-water-system manager (`fuel_tank` / `water_system`) — entity readiness audit

**Overall verdict: Partially functional.**

| Result | Summary |
|---|---|
| Technical support | **Partially functional (source-verified).** Identity/persistence, state-derived diesel quotes, bulk tiers, 15¢/L delivery fee, +20¢/L elevator premium, next-morning delivery, 5 L burn reserve, work-order fuel gating, stock-water freeze/refusal, storm/flood damage, condition wear, structure sale and NAV are all wired through live callers. Two determinate defects remain: yard fuel capacity is gated by a module constant instead of the persisted tank (High), and the water-system failure threshold disagrees with the shared structure threshold (Medium). |
| Economic viability | **Not verifiable.** No fixed-seed 365-day dispatcher run was executed (not authorized), so no utility profitability is claimed. The opening NAV anchors exceed same-day cash realisation by the auction commission and flat transport (Medium). |

Two fixed utilities are in scope: a 2,000 L `fuel_tank` (condition 80, 300,000¢ resale anchor) and one `water_system` (condition 70, 1 farmstead, 500,000¢ resale anchor). Machines and livestock are in scope only where they draw fuel or water. **Runtime behaviour was not re-probed** — this is a source-only audit and never claims a dispatcher path succeeds.

## Declared fixed-seed lens (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `farmer-bench-fuel-water-audit-2026` (declared audit seed; no dispatcher probe run) |
| Ruleset | `realism_v1`, livestock detail `individual` (the single resolved mode in `src/farmbench/engine/run-config.ts#resolveRunConfig` / `#resolveLivestockDetail`) |
| Opening scenario | Default `src/farmbench/engine/facade.ts#createRun` starting state; `src/farmbench/engine/scenario.ts#STRUCTURES` supplies `fuel_tank` (2,000 L, cond 80, 300,000¢) and `water_system` (1 farmstead, cond 70, 500,000¢) |
| Horizon | 365 crop days / 1,460 phase ticks; terminal phase of year 1 |
| Evidence class of the lens | **source-derived** arithmetic and wiring only; **not** `runtime-probed` |

Source-derived impossibility confirmed: a fuel order placed on day 365 comes due in year 2 (`src/farmbench/tools/registry/machinery-logistics.ts#nextMorning`), so `deliveryOutsideHorizon` returns `LIMIT_REACHED` and the order never settles inside a one-year horizon (`#orderYardFuel`). This is arithmetic on current source, not a probe result.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | FS-YARD-CAPACITY |
| Medium | 2 | FS-WATER-THRESHOLD, FS-OPEN-NAV |
| Low | 3 | FS-WATER-OBSERVABILITY, FS-REPAIR-PREREQUISITE, FS-FUEL-INVARIANT |

Prior-report findings FS-YARD-CAPACITY, FS-WATER-THRESHOLD and FS-OPEN-NAV were labelled "Historical, not re-verified" in the previous pack; all three are **source-verified** in current source and remain open. Items resolved since the prior audit are listed in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional (FS-01) |
| 2 | [Capability and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Fully functional (Low observation drift) |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional (documented constants are live) |
| 5 | [Operation, capacity and refuelling](05-operation-capacity-refuel.md) | Partially functional (FS-01) |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional (threshold drift noted) |
| 7 | [Repair and parts](07-repair-parts.md) | Partially functional (Low prerequisite drift) |
| 8 | [Winter, cold and storm exposure](08-winter-layup-cold-start.md) | Partially functional (FS-02, Low observation drift) |
| 9 | [Interaction with crops, livestock and storage](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional (FS-03) |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable (Low invariant drift) |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regressions, and resolved-since-prior-audit items.
- [verification.md](verification.md) — evidence classes, inspected sources, probe status and limits.
