# The delivery enforcement farmer — agentic readiness audit (v2 re-check)

**Verdict: broken seam.** Two different gates decide whether a spot sale requires delivery. The engine helper `deliveryEnforcementEnabled` returns **true** for a default `--seed 1` standard run (`configId:'standard'`), but `sell_spot`'s local `hasDeliveryInfrastructure` ignores `standard` and therefore sets `enforceDelivery=false` unless the caller supplies `enforceDelivery:true`. A default run can settle direct at the offer, with no booking or haul. Both `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches exist and work once enforcement is actually on.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`events-markets`, `marketing-channels`, `compliance-trade`, `simulation`, `validity-evidence`, `agent-readiness`).
- Findings are **source-verified** by tracing caller chains. No fixed-seed dispatcher probe was completed (environment EIO on `node_modules`; see prompt 29 README), so the default-run behaviour is a source inference, not an observed probe result. No live model was invoked.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Enforcement flag in tool results, not in `buildObservation`. |
| 2. Flag source | [stage-2-flag-source.md](stage-2-flag-source.md) | Two disagreeing gates; standard default is ON in one, OFF in the other. |
| 3. Sell branches | [stage-3-sell-branches.md](stage-3-sell-branches.md) | `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` both live. |
| 4. Booking dependency | [stage-4-booking-dependency.md](stage-4-booking-dependency.md) | Enforced sale needs a delivered lot or a scheduled haul; elevator requires haul. |
| 5. Settlement path | [stage-5-settlement-path.md](stage-5-settlement-path.md) | Cash posts at `sellSpotLot`; enforcement decides when that call is allowed. |
| 6. Default-run probe | [stage-6-default-run-probe.md](stage-6-default-run-probe.md) | Probe attempted and blocked; source says direct settlement. |
| 7. Evidence | [stage-7-evidence.md](stage-7-evidence.md) | No paired enforcement-on/off reference case exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash effects; the seam changes when they are gated. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- Engine gate: `engine/market-system.ts:146-177` (`deliveryEnforcementEnabled`), true for `state.configId === 'standard'` (`:155`) or `state.elevator !== undefined` (`:156`) or an explicit `override === true` (`:154`).
- Tool-local gate: `tools/registry/markets-tool-sell-spot.ts:74-89` (`hasDeliveryInfrastructure`) checks `state.elevator`, `configId.includes('delivery')` and state flags — **not** `configId === 'standard'`. Used at `:224-229`.
- Default opening state: `engine/scenario.ts:542-594` sets `configId:'standard'` (`:544`) with no `elevator` field (`:542-594`); `state.elevator` is first written by `settle_elevator` at `tools/registry/logistics.ts:1868`.
- Escalate-only wrapper: `effectiveDeliveryEnforcement` (`logistics.ts:269-279`), used by `haul_load` (`:1152-1155`) and `settle_elevator` (`:1919-1922`).
