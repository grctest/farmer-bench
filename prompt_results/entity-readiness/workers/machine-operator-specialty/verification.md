# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent directing a machine operator through one season of field and harvest work.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- `machineCapabilityVerdict` returns `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` with enabling
  tools - true (machine-capability.ts:172-320).
- Combine setting-window consumers are live with persisted loss - true
  (machinery-system.ts:1560-1620; harvest.ts:840-860).
- `workWindowGateForOrder` is the exported order-level authority - true
  (work-windows.ts:340-354).
- Documentation drift: the prompt cites `src/farmbench/engine/labor-management.ts` (American
  spelling) as non-existent; the live module is `labour-management.ts` and is the single hiring
  authority (`hireWorker`, `hireMarketCandidate`, `trainWorker`, `ROLE_WAGE_BAND`).

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, plus README/CHANGELOG. Other topic pages were not read in full;
source was authoritative. `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent in this checkout - a
documentation-availability limitation.

## Source files read

`engine/machinery.ts`, `machinery-system.ts`, `harvest.ts`, `crop-completion-harvest.ts`,
`work-windows.ts`, `workforce.ts`, `labor.ts`, `labor-system.ts`, `labour-management.ts`,
`task-assignments.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`,
`scheduler/capacity.ts`, `delegation.ts`, `worker-performance.ts`, `crew-morale.ts`,
`labour-compliance.ts`, `safety-system.ts`, `contractor-capacity.ts`, `coop-system.ts`,
`tick.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `state/invariants.ts`,
`state/invariants-foundation.ts`, `state/foundation-seams.ts`,
`tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`,
`tools/registry-work-order-harvest.ts`, `tools/registry/labor.ts`, `labor-payroll.ts`,
`labor-performance.ts`, `workforce.ts`, `catalog/data/labour/labour.json`,
`catalog/data/equipment.json`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence establishes the gates exist and the Low findings; it does not prove a
dispatcher path succeeds. No opening-scenario variant was compared.
