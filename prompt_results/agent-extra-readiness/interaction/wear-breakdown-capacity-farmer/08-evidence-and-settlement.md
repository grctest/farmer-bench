# Stage 8 — Evidence and settlement

Persona step: decide whether a fixed-seed year shows slots falling with condition and cost charged, or whether the fleet is cosmetic.

## Runtime probe (label: runtime-probed)

Node 26 `--experimental-strip-types` with a `globalThis.Bun` catalog-I/O shim and `bun:sqlite` loader alias; no Bun binary, provider or persistence calls. Seed `1`.

- Baseline `createRun({seed:'1'})` → 10 machines; `get_action_capacity` → `{crew:1, machines:10, trucks:1, overheadReserveHours:1.36, availableCrewHours:5.66}`.
- Synthetic single-machine grounding (`condition:39, outOfService:true, readyTick:1000`): `machines:9`, `trucks:1`.
- Synthetic all-machine grounding: `machines:1`, `trucks:0`; `get_machinery_status` showed `grounded:true, outOfService:true`.
- No work-order wear accumulation, lay-up cost posting or repair charge was executed; those are **source-verified** only.

## Settlement assessment

The fleet is **not cosmetic**: capacity follows condition in bulk (10→9→1), breakdowns pause orders, and wear/lay-up/repair post real ledger entries. It is **incomplete** in two ways: a phantom one-machine slot prevents a true zero-fleet state, and the grounding notice carries no enabling tool for repair. Neither makes the whole mechanic advisory.

## Fix priorities

1. `capacity.ts#capacityResourcesForState:232` — make serviceable count authoritative when a fleet exists; keep `base.machines` as fallback only.
2. `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2208-2310` — add `MACHINE_GROUNDED: 'repair_machine'`.
3. Expose `serviceableMachines` in `get_action_capacity` and `Observation.capacity`.
4. Document standard-vs-realism lay-up gating (or add standard automatic lay-up).
