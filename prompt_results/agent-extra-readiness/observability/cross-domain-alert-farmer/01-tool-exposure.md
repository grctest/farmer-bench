# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The merged list is on every `get_observation` (`alerts` field,
  observe.ts:4678-4686, returned at observe.ts:4330-4711), and the observation
  tool is registered read-only in every phase
  (`src/farmbench/tools/registry/observe.ts#observeToolEntries`).
- The individual feeds are independently reachable through domain reads and
  status tools (`get_field_status`, `get_machinery_status`, `get_water_status`,
  `get_waste_status`, `get_herd_status`, `get_security_status`, and the
  `observe` group's `get_*` entries) registered by their own domain modules.
- Alerts are plain data rows, so a text-only agent can act on them.

## What is broken or missing

- There is no `get_alerts` tool that pages the merged list with its sources; the observation slice is the only merged view, and it is not paged.
- The per-domain tools do not share a row shape with `AlertObservation`, so reconciling "merged vs individual" requires manual matching by id.

## Fix

- Add a paged `get_alerts` read that returns the merged rows with `source` and supports filtering by source/severity, built on the same fan-in function.
