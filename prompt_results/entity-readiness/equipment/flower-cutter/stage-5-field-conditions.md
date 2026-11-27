# Stage 5 — Best and worst field conditions (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools/systems | Weather/soil observations (`get_field_status`, `get_observation`) plus machinery/scheduler tick systems. |
| Engine | `weatherWearMultiplier` mud/frozen/forced factors (`machinery.ts:152-175`); `machineWorkRateFactor` scales progress by persisted condition (`:286-293`); `machineGrounded` < 40 (`:578-580`); `workWindowForDay`/`assessWorkWindow` smoke/lightning/trafficability (`work-windows.ts`); `flowerHarvestReady` requires flowering stage + catalog cut window + remaining cuts (`flower-contract.ts:113-145`). |
| Scheduler/Night | Grounded machines and trafficability-blocked fields pause orders with `advance_one_day`/`install_tile` enabling tools (`machinery-system.ts:280-293`; `scheduler/index.ts:830-850`). |
| State/invariants | Soil water/temperature, stand stage, cutter condition persisted. |
| Observation/alert | `buildObservation` publishes work-window alerts, field forecasts, per-machine condition and cut-window/stage views (`observe.ts`, `observe-views.ts`, `work-windows.ts#workWindowAlerts`). |
| Ledger/NAV | Weather damage changes condition → resale once; no cash at observation. |
| Symbols | `machinery.ts#weatherWearMultiplier/#machineWorkRateFactor/#machineGrounded`; `flower-contract.ts#flowerHarvestReady`; `weather.ts#weatherForField`; `work-windows.ts#assessWorkWindow`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Persisted condition used by wear/rate/grounding | source-verified | Helpers read machine state, not caller labels. |
| Bloom stage, rain risk and trafficability reach observation before commitment | source-verified | `flowerHarvestReady` gates completion and observation publishes stage/forecast/work-window views. |
| Cut outside window consequential | source-verified | Completion re-checks `flowerHarvestReady` (`flower-contract.ts:130-145`); a booked order cannot settle after the window closes. |

**No finding at this stage.** **Regressions:** positive — a dry trafficable bloom block inside a cut window settles a cut; negative — mud/frost or closed window pauses/refuses with an enabling tool and no grade mutation.
