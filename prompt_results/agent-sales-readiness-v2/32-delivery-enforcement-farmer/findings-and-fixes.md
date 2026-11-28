# Findings and fixes — delivery enforcement farmer (current-source re-run)

Severity: high for the broken default gate and its cash-contract consequence, medium for observability/evidence, plus the shared caller-date standing seam. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; none was found fixed.

## Open findings

### F-01 — Default run silently settles direct: two disagreeing enforcement gates — High
`deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:146-177`) returns true for `configId:'standard'` (`:155`), the default opening state (`engine/scenario.ts:544`). But `sell_spot` uses a separate `hasDeliveryInfrastructure` (`tools/registry/markets-tool-sell-spot.ts:74-89`) that does not treat `standard` as infrastructure and forces `enforceDelivery=false` at `:224-229` unless the caller passes `true`. The `DELIVERY_REQUIRED` branch (`:286-304`) is then never evaluated in a plain seed-1 run, and cash posts directly through `sellSpotLot` (`:613-635` → `engine/markets.ts:794-927`).
**Fix:** delete `hasDeliveryInfrastructure` and the `noHaulInfrastructure` short circuit; call `effectiveDeliveryEnforcement(state, input['enforceDelivery'])` (`logistics.ts:273-279`) unconditionally at `:224-229` (escalate-only semantics preserved).

### F-04 — `sell_spot` standing change uses caller-supplied dates — Medium
Shared with prompt 31 F-01: `markets-tool-sell-spot.ts:707-750` lowers standing from caller `deliveryDay`/`deliveryYearIndex` without a persisted booking, which can reprice the sale through `counterpartySalePriceCents` (`market-system.ts:1040-1061`).
**Fix:** remove the sale-time standing branch and rely on `applyDeliveryWindowMisses` (`market-system.ts:743`, night `:325`).

### F-02 — Enforcement flag is not observable before a call — Medium
`buildObservation` (`engine/observe.ts`) and its slices (`observe-views.ts:615-681`) do not expose the resolved flag; it appears only in results of `sell_spot` (`:791`), `haul_load` (`logistics.ts:1152`) and `settle_elevator` (`:1919`).
**Fix:** add `deliveryEnforcementEnabled: effectiveDeliveryEnforcement(state)` to the observation elevator slice with the resolved source.

### F-03 — No paired default/enforced seed-1 reference case — Medium
`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios but no mode comparison; the per-lens `32-delivery-enforcement-farmer` counterfactual records only a cash delta. **committed-artifact.**
**Fix:** add two seed-1 scenarios asserting `DELIVERY_REQUIRED`, booking id, cash delta and standing, and wire them into `reference:check`.

### F-05 — `state.elevator` only exists after a first settlement — Low
`state.elevator` is written by `settle_elevator` (`logistics.ts:1868`), so the engine gate's `state.elevator !== undefined` clause (`market-system.ts:156`) cannot activate before an elevator sale, leaving `configId === 'standard'` as the only default-way-on clause.
**Fix:** initialise `elevator` in `createInitialFarmState` (`engine/scenario.ts`) for delivery-enabled runs, and keep the gate single-sourced.

## Confirmed working (no fix required) — all source-verified

- Both `DELIVERY_REQUIRED` (`:286-304`) and `DELIVERY_DEFERRED` (`:594-608`) branches exist and route correctly.
- `scheduleHaulBooking` (`logistics.ts:598-752`) creates a binding booking/work order; `haul_load` requires one (`:960-978`).
- `settle_elevator` refuses unsettled non-elevator lots with `NOT_AT_ELEVATOR`/`enablingTool:'haul_load'` (`logistics.ts:1381-1418`).
- `effectiveDeliveryEnforcement` is escalate-only (`logistics.ts:273-279`) and is echoed by haul and settle tools.
- Cash, receivables, standing and inventory mutations in both modes are real (`markets.ts:857-927`; `logistics.ts:1764-1907`).

## Fix order

1. F-01 — unify the gate so the default run enforces delivery.
2. F-04 — remove caller-controlled standing changes.
3. F-02 / F-03 — expose and prove the mode.
4. F-05 — initialise elevator state for delivery-enabled runs.
