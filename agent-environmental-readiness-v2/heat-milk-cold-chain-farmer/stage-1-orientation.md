# Stage 1 — Orientation

**Verdict: Mostly ready.** Tank temperature, cooler capacity, dump share and the ambient forecast are all observable, but the alert names the wrong tool and observation uses a binary dump share.

## What works

- `src/farmbench/engine/observe.ts#HerdObservation` (`observe.ts:194-262`) includes `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare` for dairy herds, populated in `observe-views.ts:1414-1431` from the persisted cooler seam and `tankDumpShare`.
- `observe-alerts.ts:959-966` emits `dairy:tank:{herdId}` when `tankTempC > 3`, with the message “call cool_tank before the load is dumped”.
- `get_weather_forecast` exposes ambient tMax; `manage_dairy action=get_dairy_status` returns `{tankTempC, cooler, dumpShare: tankDumpShare(tankTempC)}` (`tools/registry/animal-care.ts:1366-1377`).
- The opening herd is a layer herd, so the agent must buy a dairy cow herd; `buy_livestock` and `manage_dairy` are registered and the tool description reports enabling tools on prerequisite rejection.

## What is broken / missing for an agent

- The alert's `enablingTool` is `'manage_livestock'` (`observe-alerts.ts:965`) but `cool_tank` is dispatched by `manage_dairy` (`tools/registry/animal-care.ts:1279-1300`). An agent that follows the enabling hint calls the wrong tool.
- `observe-views.ts:1427-1428` sets `dumpShare` to 1 whenever `tankTempC > 3`, whereas settlement uses graded `tankDumpShare` (e.g. 0.22 at 5 °C) — perception overstates the loss and disagrees with `get_dairy_status`.
- `enterpriseAlerts` calls `tankDumpNotice` with `dumpShare: 0` (`observe-alerts.ts:1022-1030`), muting the graded warm-tank notice there.

## How to fix

- Set `enablingTool: 'manage_dairy'` and add `action: 'cool_tank'` to the alert; use `tankDumpShare(tankTempC)` in observation; pass the real graded share to `tankDumpNotice`.

## Citations

`lat.md/tools#Observations`; `lat.md/livestock#Dairy and processing`; `src/farmbench/engine/observe.ts:194-262`; `src/farmbench/engine/observe-views.ts:1414-1431`; `src/farmbench/engine/observe-alerts.ts:959-966,1022-1030`; `src/farmbench/tools/registry/animal-care.ts:1366-1377`.
