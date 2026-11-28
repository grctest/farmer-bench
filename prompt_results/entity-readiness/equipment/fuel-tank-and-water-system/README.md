# Fuel tank and water system — individual-entity readiness audit (re-run vs current source)

Entity: `fuel_tank` (2000 L, condition 80, 300000¢ resale) and `water_system` (one farmstead, condition 70, 500000¢ resale) fixed utilities (`engine/scenario.ts:109-123`). Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Diesel pricing tiers, dated delivery, tank burn with reserve, water status/freeze refusal and condition-driven sale are live, but the freeze authority lives in a livestock-owned helper, the water status lacks a dedicated farmstead action, and the published resale anchor is a cash-basis mismatch.
- **Technical support: Partial** — 120¢/L + 15¢/L, 2%/5% bulk tiers, +20¢/L elevator premium, next-morning scheduling, 5 L reserve, freeze refusal and storm/flood/repair are live. Residual gaps: FW-02 (water status read), FW-03 (freeze authority location), FW-05 (cash basis), FW-04 (repair slice alias).
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized.

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard`. |
| Horizon | 365 days, 4 phases, 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct persisted tank/water assets with capacity/condition/resale. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Tank-burn from persisted tank; water status real; cross-use gated. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Quote/burn/freeze live; observation note. |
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
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
