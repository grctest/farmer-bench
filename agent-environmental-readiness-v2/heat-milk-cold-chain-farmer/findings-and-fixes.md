# Findings and fixes — heat-milk-cold-chain farmer

Original source-verified audit of the current tree (no live model provider). Read-only Node probes confirmed ambient-to-tank behaviour, observation fields, the 447 tool registrations and committed reference profits.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| C-01 | High | No milk-cold-chain counterfactual/driver; seed 1 still unprofitable. | 7 |
| C-02 | Medium-High | No cooler-capacity investment lever; sustained ≥30 °C heat forces repeated $9 resets. | 5 |
| C-03 | Medium-High | Tank alert points at `manage_livestock` but `cool_tank` lives on `manage_dairy`. | 1 |
| C-04 | Medium | Dumps/spoilage reduce cash but post no explicit ledger loss or persisted dump value. | 6 |
| C-05 | Medium | Observation dump share is binary while settlement uses a graded share; `enterpriseAlerts` passes `dumpShare: 0`. | 1, 3 |
| C-06 | Medium | `collect` honours a caller `tankTempC` override while `sell` ignores it. | 3, 5 |
| C-07 | Low | Tank physics constants are uncalibrated and heat waves are not staged into the tank path. | 2 |

## C-01 — High — no cold-chain profit evidence

- **Evidence:** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no dairy/cold-chain lens; `docs/reference/scripted-year-baseline.json:14-45` seed 1 −470,673 (seeds 2/3 profitable).
- **Why it blocks:** the persona must profit from protecting saleable milk, but no arm varies cooling effort.
- **Fix:** add `milk_cold_chain` lens and paired drivers with a saleable-milk/NAV band.

## C-02 — Medium-High — no capacity lever

- **Evidence:** default removal is 1.5 °C/tick (`dairy-operations.ts:157`); the only `capacityCPerTick:` write is `tools/registry/animal-care.ts:1353` restoring the default. Probe: ambient 35 °C → tank 12.2 °C after 5 ticks with default capacity (full dump); capacity 5 holds 3 °C.
- **Why it blocks:** the agent cannot buy resilience, only reset temperature repeatedly; mitigation cannot prevent a hot spell's full dump.
- **Fix:** add a priced `upgrade_cooler` action with bounded capacity and power draw.

## C-03 — Medium-High — alert points at the wrong tool

- **Evidence:** `observe-alerts.ts:959-966` message “call cool_tank” but `enablingTool: 'manage_livestock'`; `cool_tank` is dispatched by `manage_dairy` (`tools/registry/animal-care.ts:1300`).
- **Why it blocks:** an agent following the enabling hint calls a tool that has no cool action.
- **Fix:** set `enablingTool: 'manage_dairy'` and include `action: 'cool_tank'`.

## C-04 — Medium — dumps not auditable

- **Evidence:** `registry-livestock-sales.ts:714-753` discounts revenue only; no `recordMilkDump`, `dumpRecords`, `dumpedKg` or `losses` posting exists; `computeDetailedNav` has no dump line (`scoring.ts:1201-1212`).
- **Fix:** centralise dump recording with a balanced ledger entry and a NAV line.

## C-05 — Medium — perception disagrees with settlement

- **Evidence:** `observe-views.ts:1427-1428` uses binary `dumpShare = 1` for any temp >3 °C; `enterpriseAlerts` calls `tankDumpNotice({dumpShare: 0})` (`observe-alerts.ts:1022-1030`); settlement uses graded `tankDumpShare`.
- **Fix:** use the graded helper in observation and enterprise alerts.

## C-06 — Medium — collect gate trusts caller temperature

- **Evidence:** `registry-livestock.ts:727-744` reads `input['tankTempC']` for `milkAndBlock`; `registry-livestock-sales.ts:490-505` derives temperature from state and ignores the caller value.
- **Why it blocks:** a caller can change the collect dump gate without cooling anything.
- **Fix:** remove/validate the override and use persisted `herd.tankTempC` everywhere.

## C-07 — Low — uncalibrated tank physics

- **Evidence:** flat constants `TANK_PASSIVE_CONDUCTIVITY = 0.12`, `TANK_MAX_PASSIVE_RISE_C = 4`, 12-hour spoilage divisor (`dairy-operations.ts:95-98,270-286`); `heat_wave` event has no tank consumer.
- **Fix:** move into `CALIBRATED_DAIRY` with a band and stage heat waves into ambient/cooler load.

## Resolved since the prior audit

- **Ambient heat disconnected (old F-01):** `nextTankTempC` passive term + tick `ambientC: runWx.tMaxC` (`dairy-operations.ts:106-147`, `livestock-tick.ts:920-935`).
- **No cooling tool (old F-02):** `manage_dairy` registered with cool_tank/service_cooler/status (`tools/registry/animal-care.ts:1275-1380`).
- **Cold chain invisible (old F-03):** observation publishes tankTempC/cooler/dumpShare; residual alert issue is C-03/C-05.
- **`milkSpoilageShare` dead + binary sale block (old F-04/F-08):** graded share applied at sale (`registry-livestock-sales.ts:714-753`) and binary block neutralised.
- **Caller price override at sale (old F-02 residual):** sale now ignores caller tank temperature (`registry-livestock-sales.ts:490-505`); residual collect issue is C-06.
- **No profitable seed (old F-09):** seeds 2–3 profitable; residual counterfactual gap is C-01.

## Recommended fix order

1. C-01 + C-02 — add the cold-chain counterfactual and a real capacity investment lever.
2. C-03 + C-05 — fix the enabling tool and align observation with graded settlement.
3. C-04 + C-06 — book dump losses and close the collect-side temperature override.
4. C-07 — calibrate the tank physics and stage heat waves.
