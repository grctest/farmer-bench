# Stage 2 - Flag source

**Question:** where is `deliveryEnforcementEnabled` set, and what is its default in a plain `--seed 1` run?

## What works (source-verified)

`deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:273-304`) is a pure read of persisted state and an optional caller override:

- `override === true` -> true (escalate-only; `false` is ignored).
- `state.configId === 'standard'` -> true.
- `state.elevator !== undefined` -> true.
- a config id containing `delivery`, or an explicit `deliveryEnforcement` / `logistics.enforceDelivery` / `extendedSystems.delivery.enforcement` / `extendedSystems.logistics.enforceDelivery` / `marketSalePaths.deliveryEnforcement` -> true.
- otherwise false.

`buildStartingState` stamps `configId: 'standard'` (`src/farmbench/engine/scenario.ts:764`) and does not create an `elevator` seam, so **in a plain `--seed 1` standard run `deliveryEnforcementEnabled` returns true**. `effectiveDeliveryEnforcement` (`src/farmbench/tools/registry/logistics.ts:277-287`) accepts only a `true` override, matching the escalate-only rule. There is no run-config or CLI knob for it (no `deliveryEnforcement` reference in `run-config.ts`, the runner or the CLI).

## What is broken or missing for an agent

### H32-01 - `sell_spot` uses a second, weaker flag and silently ignores `scheduleHaul`

`sell_spot` computes its own private `hasDeliveryInfrastructure(state)` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:85-105`) and then:

```
noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input.enforceDelivery !== true
enforceDelivery = noHaulInfrastructure ? false : effectiveDeliveryEnforcement(...)
```

(`markets-tool-sell-spot.ts:288-293`). `hasDeliveryInfrastructure` omits the `configId === 'standard'` rule that `deliveryEnforcementEnabled` has, and returns false until an elevator seam exists. Therefore:

- In the default opening state (`standard`, no elevator, no flags) the engine function says **true** but `sell_spot` uses **false**: the `DELIVERY_REQUIRED` branch (`:342-360`), the destination ranking (`:310-320`) and the queue gate (`:732-744`) are all skipped and the sale settles directly.
- `scheduleHaul: true` is accepted but ignored, and it is **not** echoed in `ignoredArgs` (`CALLER_SPOT_OVERRIDE_ARGS` at `:108-121` does not include it). The only echo is `enforceDelivery:false` when enforcement is true (`:853-858`).

**Why it matters:** this is exactly the suspected seam. The documented standard-run contract ("a caller cannot opt out of the engine delivery mandate", `lat.md/marketing-channels.md`; test `tests/unit/sales-tails-delivery.test.ts:66-105`) is only true when the state already has an `elevator`; a fresh run settles direct. The scripted year's `sell_spot(..., scheduleHaul: true)` calls (`src/farmbench/runner/scripted.ts:829-834`) therefore do not book a haul at the start of a run. The agent cannot tell from the call result that its `scheduleHaul` request was dropped.

**Exact fix:** make `sell_spot` call `effectiveDeliveryEnforcement` alone (the escalate-only function), or fold the `standard` case into `hasDeliveryInfrastructure` and document the no-infrastructure exception. Echo `scheduleHaul` in `ignoredArgs` whenever it did not take effect. Keep `enforceDelivery: true` as the only caller override.

## Evidence

- Source symbols: `deliveryEnforcementEnabled`, `effectiveDeliveryEnforcement`, `hasDeliveryInfrastructure`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:288-293`) -> `effectiveDeliveryEnforcement` -> `deliveryEnforcementEnabled` (`market-system.ts:273-304`); `configId` set at `scenario.ts:764`.
- No dispatcher probe was run; the branch outcome is read from the source.
