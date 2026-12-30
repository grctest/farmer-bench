# 03 — Purchase exposures: are the four buy tools exposed, routed and real?

**Question.** Are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed and real cash debits under `--seed 1`?

**Stage verdict: PASS (all four are exposed, dispatched, and debit real cash), with a caveat that every one of them is also callable for free via a lower-fidelity or non-paying path for some decisions.**

## Exposure and routing (source-verified)

- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` registers all four tools with `phase: '*'` (orders 79, 80, 81, 82). `availableToolsForState` in `src/farmbench/tools/registry.ts` returns all four in every phase (`probe-01-orientation-exposures.seed1.out` → `infoToolsExposedByPhase` all `true` for morning/afternoon/evening/night).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` includes `infoEconomyToolEntries`; the dispatcher `invokeTool` in `src/farmbench/runner/dispatcher.ts` routes by name.
- Each purchase handler calls `src/farmbench/tools/registry/info-common.ts#payCash` (ledger posting + `state.finance.cashCents` debit) and `withInfo` (mutates `state.extendedSystems.infoNetwork`), plus `addOwnerHours` for owner-time cost:
  - `buy_sensor` → `payCash(state, costCents, 'Sensor purchase: ...', 'equipment')`
  - `subscribe` → `payCash(state, offer.costCents, 'Information subscription: ...')`
  - `scout_field_visit` → `payCash(state, costCents, 'Scouting visit: ...')`
  - `run_strip_trial` → `payCash(state, trial.costCents, 'Strip trial setup: ...')`
- `info-records.ts#toSensorState` / `toStripTrialState` mirror the purchase into the public `state.sensors` / `state.stripTrials` seams.

## Runtime evidence (seed 1, dispatcher)

From `probes/probe-01-orientation-exposures.seed1.out`:

| Tool | Args | Code | Cash delta | Persisted state |
|---|---|---|---|---|
| `buy_sensor` | `soil_moisture_probe`, `fieldId: F-001` | `OK` | `-24,000` | 1 installed sensor in `extendedSystems.infoNetwork.sensors` and `state.sensors`; `navDelta: 0` |
| `subscribe` | `agronomy_service` | `OK` | `-42,000` | 1 `subscriptionRecord` (expires year 0, day 365); owner hours 0.5 |
| `scout_field_visit` | `F-001`, `focus: nutrient` | `OK` | `-2,500` | 1 record in `infoNetwork.scoutingHistory`, 1 in `field.scoutingHistory`; owner hours 0.75 |
| `run_strip_trial` | `corn`, `corn_early_95rm` vs `corn_full_110rm`, 1 year, 2 reps | `OK` | `-8,200` | 1 record in `infoNetwork.stripTrials` and `state.stripTrials`; owner hours 2.5 |

From the two full-season arms (`probes/probe-03-season-ab-paid.seed1.err`):
- `buy_sensor OK` cost 24,000; `subscribe OK` cost 42,000; `run_strip_trial OK` cost 8,200 before any field work.

## Failure paths that work (source verified)

- Duplicate sensor / scope → `DUPLICATE_SENSOR`; `quantity > 1` refused (one active unit per sensor+scope); expired hardware stops counting against `MAX_SENSORS`.
- Duplicate subscription → `ALREADY_ACTIVE`; `subscribe` rejects caller-supplied `noiseMultiplier` (`VALIDATION_ERROR`), so fidelity is catalog-owned.
- `scout_field_visit` with an unknown field → `UNKNOWN_FIELD`; bad focus → `VALIDATION_ERROR`.
- `run_strip_trial` with fewer than two registered varieties for the chosen crop → `UNKNOWN_CROP`; equal varieties → `VALIDATION_ERROR`. Notably only three crops (`canola`, `cut_flowers`, `sunflower_flowers`, plus the full `corn` crop id via its two SKUs) have two registered varieties, while the scripted default crop id `corn_early` has only one (`corn_early_95rm`) and therefore cannot seed a trial at all. (`probe-01` first attempt with `cropId: 'corn_early'` returned `UNKNOWN_CROP`.)
- Owner-hours exceeded → `NO_OPERATOR` (per-day cap `MAX_OWNER_WORK_HOURS_PER_DAY`).
- Cash short → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`.

## Caveats for the ROI lens

- **Subscription is season-scoped.** `subscribe` stores `expiresDay: 365` in year 0 (probe-01 `subscribe.data.expiresAt`). A subscription bought on day 1 covers the single 365-day season only; it cannot be amortised across years.
- **A free scouting walk competes with the paid visit.** `scout_field` (`src/farmbench/tools/registry/field-work.ts`, order 17.5) writes a `field.scoutingHistory` treatment record with no `payCash` call and no owner hours. The paid `scout_field_visit` is the only path for nutrient/moisture/stand foci, but for pest/weed it is not the only way to get a treatment decision. See stage 04.
- **Sensors and subscriptions are noise-reduction multipliers, not information unlocks.** They multiply observation precision by 0.5–0.72 and 0.55–0.65 (`sensorNoiseMultiplier` / `subscriptionNoiseMultiplier`), clamped at 0.15. If an agent's decision is far from a threshold the noise reduction does not change the action.
