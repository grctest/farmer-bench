# Verification — `skid_loader_bucket`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed for this audit.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.

Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.
## Method

Source-first: current `src/` files named by the prompt were read directly before consulting prior reports. No `bun test`, no full check chain and no live model provider were run, per prompt scope. No fixed-seed public-dispatcher probe was authorized, so runtime behavior is explicitly **not re-probed**.
## Symbol verification

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Distinct catalog machine | `catalog/data/equipment.json:439` | source-verified | present |
| `construct` operation published | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | present |
| Attachment selector in public schema | `tools/input-schema-fallbacks.json` `start_work_order` | source-verified | present (was fixed) |
| Selector enforced at activation | `engine/scheduler/machine-capability.ts:347-386` | source-verified | present |
| Construct gain +10, idempotent | `engine/infrastructure-assets.ts:89,940-1008` | source-verified | present |
| Used mint 58/2000 h | `engine/machinery.ts#USED_MACHINE_CONDITION; tools/registry/machinery.ts:1204-1206` | source-verified | present |
| Switch 0.5 h / 8 kph | `engine/machinery.ts#ATTACH_SWITCH_HOURS, #SWITCH_TRAVEL_KMH` | source-verified | present |
| Configure-before-bind refusal | `tools/registry/machinery-configure.ts:147-165` | source-verified | open (Medium) |
| Fuel fallback drift | `tools/registry/machinery.ts:159-174,844-847; engine/machinery-system.ts:101-107` | source-verified | open (Low) |
| Dual repair basis documented | `lat.md/machinery-labor.md:15,61` | source-verified | fixed |
| Per-machine NAV | `engine/scoring.ts#computeNav:549-550` | source-verified | present |
| Entity profit evidence | `README.md:3-5; docs/reference/scripted-year-baseline.json` | committed-artifact | absent (Medium) |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency under a live 365-day run, and entity profitability are not claimed. The scripted-year artifact is dated committed evidence, not proof of today's runtime behavior.

## Verdict

**Partially functional** — technical support is source-verified end to end (with one Medium workflow gap and one Low observation drift); economic viability is not evidenced by a per-entity fixed-seed path.
