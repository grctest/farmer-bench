# The delivery enforcement farmer — agentic readiness audit (current-source re-run)

**Verdict: broken seam — unchanged.** Two gates decide whether a spot sale requires delivery. `deliveryEnforcementEnabled` returns **true** for a default `--seed 1` standard run (`configId:'standard'`), but `sell_spot`'s local `hasDeliveryInfrastructure` ignores `standard` and forces `enforceDelivery=false` unless the caller passes `enforceDelivery:true`. A default run can settle direct at the offer with no booking or haul. Both `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches exist and work once enforcement is actually on.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `events-markets#Market report rhythm`, `marketing-channels#Direct channels`, `marketing-channels#Elevator and freight`, `compliance-trade#Application label checks`, `tools#Observations`. Persona: run one default `--seed 1` season and one with enforcement enabled, call `sell_spot` in each, try to settle without a booking.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model and no dispatcher run (would write run artifacts outside the assigned folders); the default-run behaviour is a source inference, not an observed probe.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Enforcement flag in tool results, not in `buildObservation`. |
| 2. Flag source | [stage-2-flag-source.md](stage-2-flag-source.md) | Two disagreeing gates; standard default ON in one, OFF in the other. |
| 3. Sell branches | [stage-3-sell-branches.md](stage-3-sell-branches.md) | `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` both live. |
| 4. Booking dependency | [stage-4-booking-dependency.md](stage-4-booking-dependency.md) | Enforced sale needs a delivered lot or scheduled haul. |
| 5. Settlement path | [stage-5-settlement-path.md](stage-5-settlement-path.md) | Cash posts at `sellSpotLot`; enforcement decides when that call is allowed. |
| 6. Default-run probe | [stage-6-default-run-probe.md](stage-6-default-run-probe.md) | No dispatcher probe run; source says direct settlement. |
| 7. Evidence | [stage-7-evidence.md](stage-7-evidence.md) | No paired enforcement-on/off reference case. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash effects; the seam changes when they are gated. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts (source-verified)

- Engine gate `deliveryEnforcementEnabled` (`engine/market-system.ts:146-177`): true on `override===true` (`:154`), `configId==='standard'` (`:155`), `state.elevator!==undefined` (`:156`), config/location flags (`:157-175`).
- Tool-local gate `hasDeliveryInfrastructure` (`tools/registry/markets-tool-sell-spot.ts:74-89`) omits `configId==='standard'`; used in the short circuit at `:224-229`.
- Default opening state `engine/scenario.ts:544` sets `configId:'standard'` with no `elevator`; `state.elevator` first written by `settle_elevator` (`logistics.ts:1868`).
- Escalate-only wrapper `effectiveDeliveryEnforcement` (`logistics.ts:273-279`), used by `haul_load` (`:1152`) and `settle_elevator` (`:1919`).
- Both branches: `DELIVERY_REQUIRED` (`markets-tool-sell-spot.ts:286-304`) and `DELIVERY_DEFERRED` (`:594-608`).
