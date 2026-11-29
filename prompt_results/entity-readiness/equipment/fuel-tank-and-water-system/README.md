# Fuel tank and water system — individual-entity readiness audit (re-run vs current source)

Entity: `fuel_tank` (2000 L, condition 80, 300000¢ resale) and `water_system` (one farmstead, condition 70, 500000¢ resale) fixed utilities (`engine/scenario.ts:111,119`). Re-audited 2026-11-28 against current `src/` and `lat.md/`; every claimed gap re-derived, none inherited on trust.

## Verdicts
- **Overall: Partially functional.** Diesel pricing tiers, dated delivery, tank burn with reserve, water status/freeze refusal, storm/flood damage, repair and condition-driven sale are live. Four gaps remain: freeze authority lives in a livestock-owned helper, water status lacks a dedicated farmstead action, the published resale anchor is a cash-basis mismatch, and the repair-structure export is a filter alias.
- **Technical support: Partial** — 120¢/L + 15¢/L, 2%@500 / 5%@1000, +20¢/L elevator premium, next-morning scheduling, 5 L reserve, freeze refusal and storm/flood/repair are source-verified. Residual: FW-02, FW-03, FW-04, FW-05.
- **Economic viability: Not verifiable from source-only.** No fixed-seed public-dispatcher probe was authorized; no utility profit figure is published.

## Re-run finding status (do not inherit stale list)
| ID | Severity | Status | Current-source basis |
|---|---|---|---|
| FW-01 | High | **RESOLVED** | `tools/registry/machinery-logistics.ts#scheduleFuelDelivery:888` with callers `:762,1019`; dated fill via `nextMorning:833`. |
| FW-02 | Medium | **OPEN** | `water-operations.ts#waterSystemStatus:201` has livestock callers only; `manage_water_ops` `trough` action (`registry/water-operations.ts:83-93`) uses `checkStockWater` → `waterFreezeFraction` directly, not the full supply/failure seam. |
| FW-03 | Medium | **OPEN** | `waterFreezeFraction` is defined at `engine/livestock-reserves.ts:100` and imported by `water-operations.ts:11`; prompt cites it as a water-operations helper. |
| FW-04 | Low | **OPEN** | `machinery-repair.ts#repairStructureToolEntries:572` is `repairToolEntries.filter(...)`; registration uses `repairToolEntries` (`registry/machinery.ts:1547`). |
| FW-05 | Medium | **OPEN** | Book anchors 300000¢/500000¢ are persisted; cash quotes use `machinery.ts#realisticResaleValueCents:477` with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1503`). |

**Open count: 4 (Medium 3, Low 1, High 0, Critical 0). Previously resolved: FW-01, plus absent-quote and absent-reserve stale claims.**

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default). |
| Opening scenario | `standard`. |
| Horizon | 365 days / 4 phases / 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct persisted tank/water assets with capacity/condition/resale. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Tank burn from persisted tank; water status real; cross-use gated. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Quote/burn/freeze live; observation note (FW-02). |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | Price tiers and 5 L reserve enforced by live quote/delivery. |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Dated next-morning delivery via `scheduleFuelDelivery`; reserve honoured. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Condition decay and failed-water stops supply. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` reachable; slice alias (FW-04). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Freeze live; authority in livestock-reserves (FW-03). |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Dry tank throttles work; frozen water refuses stock; no litre double-count. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale once; anchor overstates cash (FW-05). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections and recovery paths live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked open findings with fixes and regressions, plus resolved-claim diff.
- `verification.md` — evidence matrix, evidence classes, non-probes, now-fixed items.

## Scope guardrails observed
No source, test, catalog, config, `lat.md/`, prompt or reference artifact was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after current-source findings were formed.
