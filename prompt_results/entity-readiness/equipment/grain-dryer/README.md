# Grain dryer — individual-entity readiness audit (re-run vs current source)

Entity: `grain_dryer` / `DryerState` — a `FarmState.dryer` state seam (`drying.ts#DryerState:36-38`, `state/types.ts:537-544`) with `grain_dryer_controller` automation. Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Batch planning, fuel pricing, moisture/grade settlement and storage handoff are live, but the heat-damage onset is 35 °C in source (not the prompt's 60 °C), the dryer is a state seam rather than a structure asset, and no Night wear/hazard progression was found.
- **Technical support: Partial** — `estimateDrying`, calibrated fuel band, batch math, fuel ledger, heat/mycotoxin/entry gates and graded sale are live. Residual gaps: GD-01 (heat threshold), GD-02 (state seam), GD-05 (no dryer wear pass), GD-03 (generic automation schema), GD-04 (repair slice alias).
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized.

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard`. |
| Horizon | 365 days / 4 phases, 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Dryer is `FarmState.dryer` + controller automation, not a structure (GD-02). |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Wet-grain-only gate and storage handoff live. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Weather/lot state drive estimate; heat damage above 35 °C (GD-01). |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | Calibrated fuel band live; automation keys generic (GD-03). |
| 5 Operation, capacity | `stage-5-operation-capacity.md` | Batch hours/gallons/cents arithmetically consistent, 500 bu/h ceiling. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | No Night dryer wear/hazard pass (GD-05). |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` reachable; slice alias (GD-04). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Ambient reaches estimate/equilibrium; storm/flood reach site. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Persisted moisture/grade, heat stamp and sample-grade live. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Condition-driven sale/seam note; no dedicated dryer disposal seam. |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Fuel/overheat/full-bin/serviced-gate codes live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
