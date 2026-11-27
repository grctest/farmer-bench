# Stage 8 — Evidence and settlement

Persona step: decide whether a fixed-seed 365-day year produces observable evidence that every actionable slice appears.

## Runtime probe (label: runtime-probed)

Node 26 `--experimental-strip-types` with a `globalThis.Bun` catalog-I/O shim and `bun:sqlite` loader alias; no Bun binary, provider or persistence calls. Seed `1`.

- `createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')` → `OK` with `domains:[farm,livestock,machinery,storage]`, `cashFlow:{horizonDays:14,payableCents:54000,runwayDays:null,critical:false}`, `pendingInputs:0`, `readiness.crew:0`, `noticeCount:0`, `opportunities:8`.
- `get_fields`, `get_inventory`, `get_machinery_status`, `get_action_capacity`, `get_farm_plan_status` all returned `OK`.
- After three `end_phase` calls, `noticeCount` rose to 6 and the observation reflected the new phase; `get_fields` showed updated soil water. No stale view was observed in the tool path (which calls `buildObservation` directly).
- A full 365-day replay was **not run**; completeness claims for later-season slices are source-verified from `buildObservation` and its context/tail builders.

## Settlement assessment

The observation surface is **live and mostly complete**: readiness, cash flow, domains, capacity, notices and opportunities are real derived slices, not placeholders, and the tool path rebuilds each read. It is **not fully actionable**: pending inputs and readiness items lack enabling tools, three active domains lack first-class slices, and the opportunity cap (8) exceeds the documented 4. These are targeted additive fixes rather than a broken core.

## Fix priorities

1. Add `enablingTool` to `pendingInputs` and readiness items (`observe.ts:1774,1005,1154`; builder `observe-views.ts:2408`).
2. Add `machinery`/`bees`/`manure` slices to `Observation`.
3. Reconcile `MAX_OBSERVED_OPPORTUNITIES = 8` with `lat.md/tools.md#Observations`.
4. Add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE`.
