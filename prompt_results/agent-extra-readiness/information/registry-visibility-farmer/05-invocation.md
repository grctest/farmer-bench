# Stage 5 — Invocation

Does a listed info tool reach `invokeTool` and return a real `ok` envelope?

**Yes for the named tools.**

- `get_info_network`: phase `'*'`, no `available` predicate, handler returns
  `{ state, code: 'OK', data: informationNetworkSnapshot(state) }`
  (`tools/registry/observe.ts:1516-1531`). Read-only (`get_` prefix), so it is admitted in
  reflection too and its data is projected through observability.
- `scout_field_visit`: phase `'*'`, no state gate. The handler is a genuine paid action: it
  validates the field and focus, charges cash and owner hours, returns a noisy observation
  and appends scouting history (`tools/registry/info-economy.ts:591-...`). It returns
  `OK` only on valid input with sufficient cash; otherwise `UNKNOWN_FIELD`,
  `VALIDATION_ERROR` or `INSUFFICIENT_FUNDS` - normal validation, not a phase lock.
- `get_observation`: phase `'*'`, admitted, returns the observation plus
  `evidenceStatusSummary` (`tools/registry/observe.ts:315-345`).

The dispatcher path is `invokeTool` → `invokeToolCore` → phase check
(`isToolAvailableInPhase`) → state/prerequisite checks → `availableToolsForSession`
membership → schema validation → handler (`runner/dispatcher.ts:1026-1260`). A listed
registered tool passes all of these in its phase.

## Defect

Alias tools can never reach a handler: the dispatcher admission check compares the exact
name against `availableToolsForSession`, which never contains `request_consultation` or the
env aliases (`dispatcher.ts:1220-1248`), even though `findTool` resolves them
(`registry.ts:900-906`). A model that guesses the alias gets `PHASE_NOT_ALLOWED`, not a
real result. See 06-canonical-alias.md.

**Runtime not re-probed.**
