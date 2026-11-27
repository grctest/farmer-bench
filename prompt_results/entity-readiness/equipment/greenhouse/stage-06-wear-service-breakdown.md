# Stage 6 — Wear, service and breakdown

**Stage verdict: Not functional.** The stage's defining mechanic — a heater/vent/pump/sensor failure that removes a control from `setGreenhouseClimate`, drives the night off-target, raises disease and reports a fault code with a service work order — is entirely absent. No fault state exists on the seam, no failure roll exists in the night pass, no service action exists in the tool, and `greenhouseAlerts` emits no fault alert. This is a documented capability with no live implementation; finding and recording the gap is the point of this audit.

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Failure removes affected control from setGreenhouseClimate | no `fault`/`failed` field on `greenhouseClimate` (`field-state.ts:47-57`); `setGreenhouseClimate` validates only mode/setpoint/humidity (`greenhouse-climate.ts:102-114`) | source-verified — **absent** | Exposed, Executable |
| Night drives climate off-target after failure | `advanceGreenhouseNight` has no fault branch (`:210-274`) | source-verified — **absent** | Executed |
| Disease rises after failure | only humidity/temperature stored values feed `greenhouseDiseaseFactor` (`agronomy.ts:995`); no fault-driven humidity spike | source-verified — **absent** | Effective |
| Fault observable with specific code | `greenhouseAlerts` emits humidity/scout only (`:338-375`); `manage_greenhouse status` has no fault field (`:118-155`) | source-verified — **absent** | Observable |
| Service as reachable work order with cost/time | `repair_structure` targets `state.structures` condition (`machinery-repair.ts:300-394`), not the climate seam; no `service` action in `greenhouse.ts:48` | source-verified — **absent** | Reachable |
| Broken controller cannot report ideal conditions | not applicable — no fault state can be created | source-verified | Recoverable |
| Generic machine breakdown exists (out of entity scope) | `repair_machine` / `repairMachine` (`machinery-repair.ts:33-295`, `machinery.ts:244`) | source-verified | Context only |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse` supports `enable|climate|scout|beneficials|status` only (`greenhouse.ts:48-157`); schema admits no `service`, `faultKind` or `component` key (`input-schema-fallbacks.json`). No work-order tool creates a greenhouse-service order.
- **Registration / availability predicate:** n/a — no entry or action to register. `TOOL_REGISTRY` uniqueness unaffected.
- **Handler:** `greenhouse.ts` switch has no failure/service branch.
- **Engine mutation:** none. `setGreenhouseClimate` always returns `OK` for valid args; no fault roll mutates the seam.
- **Scheduler/Night caller:** `advanceGreenhouseNight` (`labor-system.ts:602`) integrates weather and charges energy but has no failure input; `advanceProtectedNight` (`automation.ts:560`) charges structure energy regardless of controller state.
- **Persisted state + invariants:** `FieldState.greenhouseClimate` (`field-state.ts:47-57`) carries no failure field; `assertGreenhouseState` (`invariants-extra.ts:849-876`) has nothing to validate for a fault.
- **Observation/alert:** `greenhouseAlerts` (`greenhouse-climate.ts:338-375`) has no fault code; `manage_greenhouse status` (`greenhouse.ts:118-155`) has no fault readout; `buildObservation` (`observe-views.ts:1412`) has no fault field.
- **Ledger/NAV settlement:** no service posting exists; climate energy continues at nominal mode cost (`greenhouse-climate.ts:241-249`), so a "broken" controller cannot be represented, let alone settled.

## Seven gates

Exposed **fail** (no faulted action/control removal). Reachable **fail** (no service work order). Executed **fail**. Effective **fail**. Observable/recoverable **fail** (no fault code or enabling tool). Settled/durable **n/a** (no state to settle). Repeatable **fail** (no guard path to exercise).

Top finding: **GH-02 (High)** — add fault state, failure roll, mode rejection, service action, alert code and invariant bounds as detailed in `findings-and-fixes.md`. Secondary context: `repair_structure` works for the *structure asset* (stage 7) but cannot service the climate controller.
