# 10 — Interaction with the crop and enterprise served

**Verdict: Partially functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Roll completion moves crust loss and stand state (unzoned) | `applyFieldOperationCompletion` `order.operation === 'roll'` branch (`crop-operations.ts`) | source-verified | PASS — breaks the 48 h crust accumulator, lowers `crustLossPct`, recovers `emergedPlantsPerAcre`, adjusts `yieldPotentialPerAcre` by ×1.025 (fit) or ×0.97 (wet) |
| 2 | Rolling reduces residue contact | same branch: `residueKgHa * 0.9` | source-verified | PASS |
| 3 | Pre-plant roll carries an establishment leg to sowing | `applyCropWorkOrderCompletion` `rollInWindow` → `establishmentBonusPct` (`ROLL_BONUS_LEG = 0.025`) | source-verified | PASS — reads persisted `lastRollYearIndex/Day` |
| 4 | Crust curve is calibrated and live | `crustingEmergenceLossFraction` (`timing-curves.ts`: 20–35% loss for 25–75 mm in 48 h on loam/clay_loam) | source-verified | PASS |
| 5 | `crustingStandFactor` is a deprecated alias | `crustingStandFactor` (`timing-curves.ts`) | source-verified | **OPEN (ROLLER-R-02)** — only tests call it; no production caller |
| 6 | Window outside 5 days refused at activation | `activateOperationWorkOrder` roll branch → `ROLL_WINDOW_CLOSED`, `windowDays: 5` | source-verified | PASS |
| 7 | Wrong crop / pre-plant is consequential or disclosed | `ROLL_PRE_PLANT` notice; `ROLL_WINDOW_CLOSED` notice in the completion branch | source-verified | PASS |
| 8 | Rolled state persists across `runTick` | `field.lastRollYearIndex`, `lastRollDay`, `cropStand.crust*` written to persisted state | source-verified | PASS |
| 9 | Observation reports the risk the agent paid for | `observe-views.ts` (crust fields / `crustIncident`), `observe-alerts.ts` `crop:crust:<field>` alert | source-verified | PASS |
| 10 | **Zoned field roll applies the agronomic leg** | `ZONE_COMMITTABLE_OPS` includes `roll`; `applyZoneCompletion` (`zone-commit.ts`) only scales residue + stamps; the scheduler skips `applyFieldOperationCompletion` for zoned committable ops | source-verified | **FAIL — ROLLER-01 (High)** |

## Trace

- **Public tool / action / schema.** Roll is booked through `start_work_order`
  (`operation: 'roll'`, domain `scheduler`, order 10, phase `M/A/E`) and activated through
  `activate_work_order` (order 12). There is no dedicated `roll_field` tool.
- **Registration and availability predicate.** `schedulerToolEntries` → `TOOL_REGISTRY`; phase gate
  only; `operation` is part of the closed generated schema.
- **Handler.** `createOperationWorkOrder` → `createWorkOrder`; completion through
  `createSchedulerSystem` (`scheduler/index.ts`).
- **Engine mutation.**
  - Unzoned: `applyFieldOperationCompletion` roll branch (crop-operations.ts) writes
    `field.residueKgHa`, `field.lastRollYearIndex/Day` and the `cropStand` crust fields
    (`crustRain48hMm`, `crustLossPct`, `emergedPlantsPerAcre`, `crustLossPosted`,
    `crustLossCount`, `yieldPotentialPerAcre`), plus `ROLL_PRE_PLANT` / `ROLL_WINDOW_CLOSED`
    notices.
  - Zoned: `applyZoneCompletion` (`zone-commit.ts`, case `'roll'`) writes only
    `residueKgHa * zoneFactor(0.9, fraction)` and `lastRollYearIndex/Day` — **no crust break, no
    emergence recovery, no yield potential change, no notice**.
- **Scheduler / Night caller.** `createSchedulerSystem` skips
  `applyFieldOperationCompletion` when `progressed.order.zones !== undefined && isZoneCommittableOp(order.operation)`;
  `roll` is in `ZONE_COMMITTABLE_OPS`, so the zoned path never reaches the roll settlement.
- **Persisted state and invariants.** `field.cropStand.crust*`, `field.lastRollYearIndex/Day`,
  `field.residueKgHa`; `assertStateInvariants` validates the persisted roll date shape.
- **Observation / alert.** `get_field_status` / observation expose `crustLossPct`, `crustIncident`;
  `crop:crust:<field>` alert fires at `crustLossPct >= 10`. `establishmentBonusPct` is surfaced in
  the field view.
- **Ledger / NAV settlement.** No direct ledger entry; the roll changes `yieldPotentialPerAcre`
  and `stand` population, which flow into harvest yield and therefore NAV. Fuel/wear settle on the
  same order (see 06/07).
- **Exact source symbols.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`,
  `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`,
  `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`,
  `src/farmbench/engine/timing-curves.ts#crustingStandFactor`,
  `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`,
  `src/farmbench/engine/scheduler/zone-commit.ts#ZONE_COMMITTABLE_OPS`,
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
- **Evidence class:** `source-verified`; the committed suite
  (`tests/unit/entity-readiness/equipment-roller.test.ts`, R-04/R-12) covers the unzoned fit/wet
  roll, the late-window notice and the pre-plant establishment leg — but **not** the zoned path
  (`committed-artifact`).

## Findings raised

### ROLLER-01 (High) — zoned roll skips crust break, emergence recovery and establishment bonus

- **Observed:** a roll order created with `zones`/`zoneId` (the default opening fields carry
  explicit zones) completes through `applyZoneCompletion`, which only reduces residue and stamps
  `lastRollYearIndex/Day`. The scheduler deliberately skips `applyFieldOperationCompletion` for
  zoned committable ops, so the entire agronomic roll leg is lost while fuel, wear and attach time
  are still charged.
- **Consequence:** a zoned roll is a pure cost with no crust/stand effect, and the agent is not
  told (no `ROLL_WINDOW_CLOSED` / `ROLL_PRE_PLANT` disclosure either). It is materially misleading:
  the agent pays for a seeded capability the engine does not apply.
- **Fix:** extract the roll agronomic settlement (crust accumulator, emergence recovery, yield
  potential, notices) into a shared helper and call it from both the whole-field branch of
  `applyFieldOperationCompletion` and the `'roll'` case of `applyZoneCompletion` (or remove `roll`
  from `ZONE_COMMITTABLE_OPS` so zoned rolls use the whole-field settlement).
- **Regression scenarios:** see `findings-and-fixes.md`.

### ROLLER-R-02 (Low, open) — deprecated `crustingStandFactor` alias

Only tests reference `crustingStandFactor`; the live curve is `crustingEmergenceLossFraction`. The
accepted state is that this alias stays deprecated with no live caller (tracked here so the
amendment does not get lost).
