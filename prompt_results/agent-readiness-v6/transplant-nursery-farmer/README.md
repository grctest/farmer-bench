# Audit index — The plug-and-transplant nursery farmer (plug as the product)

**Audit target:** `prompt_results/agent-readiness-v6/transplant-nursery-farmer/`
**Prompt:** `prompts/scenario-prompts/102-transplant-nursery-farmer.md`
**Method:** source-verified re-audit of the current `src/farmbench` tree; no tests, no live model/provider, no dispatcher probe. Prior reports and `core_plans/_work` indexes were treated as **historical leads only**.

## Persona and evidence frame

| Parameter | Recorded value | Basis |
|---|---|---|
| Seed | `farmer-bench-audit-102` (recorded; **not exercised**) | Persona requires a fixed seed; runtime probing was not authorized, so no seed-specific outcome is claimed. All decisive arithmetic is seed-independent. |
| Ruleset | `realism_v1`, spatial `1 m` cells with zones + grid enabled | `src/farmbench/engine/run-config.ts#rulesetDefaults` (`rulesetId: 'realism_v1'`); `lat.md/crops.md` states the single spatial mode. |
| Opening scenario | Default opening: one owned field `F-001`, **40 acres**, two ~20-acre strip zones, starting cash `10_000_000` cents | `src/farmbench/engine/scenario.ts#buildOpeningFarm` (`acres: 40`), `#buildOpeningStripZonesForField`, `STARTING_CASH_CENTS`. |
| Horizon | 365 days / one scored crop year | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, `lat.md/scoring.md`. |
| Probe status | **Runtime behavior not re-probed.** No fixed-seed dispatcher probe, no `bun test`, no live model. | Operator constraint; all findings are **source-verified** or **historical**. Committed artifacts dated before today are evidence of intent, not of current behavior. |

## Verdict

**Not agentically playable as a full-season narrow strategy on the recorded opening.** The batch lifecycle, Night health drift, alerts, observation, and the work-order hand-off are all live and source-verified, but the hand-off is gated by a population floor that a legal batch cannot satisfy on the 40-acre opening field (`F102-03`, Critical). No plug batch can be planted on the default opening, so the strategy cannot reach a saleable established crop and the economic stage is unreachable.

| Stage | Verdict | Decisive reason |
|---|---|---|
| 1 — Batch identity | **Fully functional** | Bounded, unique, idempotent-safe batches; cash charged once. |
| 2 — Planting hand-off | **Reachable but ineffective on the recorded opening** (`F102-03`) | Real work order is created, but `VALIDATION_ERROR` on population floor refuses every legal batch on 40 acres. |
| 3 — Weather survival | **Partially functional** (`F102-02`, `F102-05`, `F102-06`) | Health reaches stand population; weather factor bounded 0.9–1.0; zero-health batch accepted; two exported helpers have no live caller. |
| 4 — Alerts and windows | **Fully functional** | Readiness/health/expiry alerts with enabling tools; non-destructive missed-window path. |
| 5 — Economics | **Unreachable / not demonstrated** | Downstream of `F102-03`; two-cycle reconciliation cannot be executed on the recorded opening. |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | `F102-03` |
| High | 0 | — |
| Medium | 0 | — |
| Low | 4 | `F102-02`, `F102-04`, `F102-05`, `F102-06` |

Full fixes and regression scenarios: [`findings-and-fixes.md`](findings-and-fixes.md). Source checks and label audit: [`verification.md`](verification.md).

## Stage documents

1. [`stage-1-batch-identity.md`](stage-1-batch-identity.md)
2. [`stage-2-planting-hand-off.md`](stage-2-planting-hand-off.md)
3. [`stage-3-weather-survival.md`](stage-3-weather-survival.md)
4. [`stage-4-alerts-and-windows.md`](stage-4-alerts-and-windows.md)
5. [`stage-5-economics.md`](stage-5-economics.md)

## Resolved since prior audit (not open)

These were checked against current source and **must not be re-reported as open**:

- **Planting hand-off is live** through `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; a consumed batch becomes a real `plant_crop` work order with `seedSource: 'transplant_batch'`, `seedCostCents: 0`, `seedSettlementRequired: false`, `seedInventoryRequired: false` — no direct-seed substitution and no second seed lot.
- **`replantRecommended` counts as a failed stand**: `registry-work-order-planting.ts#createPlantingWorkOrder` treats `stage === 'failed' || replantRecommended === true` as `failedStand`.
- **`TRANSPLANT_CROPS` gained flower crops**: `cut_flowers` and `sunflower_flowers` are published.
- **`F102-01` (prior High) is resolved**: `TransplantBatchState.healthPct` exists; `src/farmbench/engine/transplants.ts#advanceTransplantNight` updates it each Night from greenhouse disease pressure; `#useTransplantBatch` banks `transplantHealthPct = effectiveFactor × 100`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` multiplies `planterPopulationFactor` (and therefore yield) by that factor. The prompt's "no health field" / "only scales a bonus" description is stale.

The single item the prompt marks still open — `F102-02` — was confirmed at its current owner (`src/farmbench/engine/transplants.ts#useTransplantBatch`, `#weatherFactorForNightMin`).
