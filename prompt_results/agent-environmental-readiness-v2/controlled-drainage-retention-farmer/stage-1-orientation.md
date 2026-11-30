# Stage 1 — Orientation

**Verdict: Functional — the field and water-ops reads expose every control lever the lens needs.**

## Design intent

`lat.md/land-water.md#Drainage` says `effectiveDrainageCoefficientMmPerDay` scales for condition, blocked outlet and asset derate, and `drainageTrafficabilityGain` reopens drained fields sooner. `lat.md/land-water.md#Water operations` covers outlet actions; `lat.md/crops.md#Soil` covers trafficability.

## What works

- [source-verified] `get_field_status` publishes the effective coefficient in mm/day (`tools/registry/observability.ts:601`, `:2271`) and `buildObservation` does so as well (`observe-views.ts:1595`).
- [source-verified] `manage_water_ops action=status` lists each field's outlet mode and `setDay` (`tools/registry/water-operations.ts:231-239`); `action=outlet` sets `free|controlled` (`:142-164`) and `action=block|unblock` persists `outletBlocked` via `setOutletBlocked` (`:165-203`).
- [source-verified] `setDrainageOutlet` writes `outletSetDay: state.clock.day` (`water-operations.ts:541-570`), so retention ageing has an observable origin.
- [source-verified] Work-window reads combine trafficability with smoke/lightning gates (`work-windows.ts#assessWorkWindow`, `lat.md/weather.md#Work windows`).

## What is broken or missing for the agent

- [source-verified] The status row does not publish the derived retention fraction itself; the agent must infer it from `mode`/`setDay` and the published coefficient (D-02, low).
- [source-verified] `outletBlocked` is not stamped with its own day, so the blocked state cannot age into a growing retention — see Stage 2 (D-01).

## How to fix

- Add `controlledDrainageRetention(field.drainage, clock.day)` to the `manage_water_ops action=status` outlet rows and to `get_field_status` (D-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Field readout shows outlet mode/coefficient/trafficability; retention fraction unpublished (Low). Open lens-level caveats: Low Derived retention fraction is unpublished (see findings-and-fixes.md).
