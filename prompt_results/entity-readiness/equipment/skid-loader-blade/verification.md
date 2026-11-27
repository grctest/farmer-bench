# Verification — `skid_loader_blade`

## Contract coverage

| Required check | How it was satisfied | Evidence class |
|---|---|---|
| Read design docs first | Direct reads of all focused `lat.md/*.md` (machinery-labor, catalog-domains, environmental-systems, land-water, finance, scoring, tool-catalog, tool-domains, tools, tool-plumbing, navigation, simulation, invariants, catalog, catalog-loaders, agent-readiness, remediation-state, code-quality-improvements, entity-readiness-implementation) plus root `README.md` and `CHANGELOG.md`; no `plans/` or `deferred/` used for status | source-verified (intent) |
| Seven stage gates | Applied per stage-01…stage-10; full trace recorded in each | source-verified |
| TOOL_REGISTRY → schema → availability → handler → mutation → scheduler/Night → observation → ledger/NAV → invariants | Traced in every stage document | source-verified |
| Every cited symbol / tool name verified with grep | All symbols below were grep-verified in current `src/farmbench`; absent symbols are findings, not assumed present | source-verified |
| Distinctness of the three attachments | `skid_loader_blade` appears **only** in `catalog/data/equipment.json:466-491`; no code branch names any of the three. Distinct catalog/acquisition/NAV/construct paths are generic; no entity-exclusive work gate exists (SLBLADE-003) | source-verified |

## Evidence-label ledger

| Label | Used for |
|---|---|
| `source-verified` | Every claim in the stage documents, derived by direct reads of current source; arithmetic from published constants |
| `committed-artifact` | Historical audit packs (`entity-readiness/equipment/skid-loader/`, dated Nov 25) and `docs/reference/scripted-year-baseline.json`; not proof of today's behavior |
| `runtime-probed` | **None** — no probe was authorized |
| `historical` | Prior skid-loader audit's claim that construct work orders never settle; current source now calls `applyStructureConstruction` via `engine/crop-operations.ts#applyFieldOperationCompletion:1211-1219` |

## Symbol / tool verification (grep)

| Name | Result |
|---|---|
| `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks` | Present only in `catalog/data/equipment.json`; absent from all other `src/` files |
| `EQUIPMENT_OPERATIONS`, `parseEquipmentCatalog` | `catalog/equipment.ts:8-29`, `:176-209` — present |
| `buyMachine`, `leaseMachineCostCents`, `sellMachine` | `engine/equipment-acquisition.ts:53,107,83` — present |
| `checkMachineConfigure`, `applyMachineWear`, `weatherWearMultiplier`, `machineGrounded`, `GROUNDED_CONDITION`, `breakdownHazard`, `repairQuoteCents`, `coldStartFailureRisk`, `resaleValueAtCondition`, `auctionSettlement` | `engine/machinery.ts` — all present |
| `applyStructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT` | `engine/infrastructure-assets.ts:813,46` — present; called by `engine/crop-operations.ts:1213-1215` |
| `machineCapabilityVerdict` | `engine/scheduler/machine-capability.ts:93` — present; called at scheduler/index.ts:883,1033,1367 and registry-work-order-activation.ts:902 |
| `buildObservation`, `computeNav`/`computeDetailedNav`, `assertStateInvariants` | `engine/observe.ts`, `engine/scoring.ts`, `engine/state/invariants.ts` — present |
| `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine`, `configure_machine`, `repair_machine`, `lay_up_machine`, `schedule_maintenance`, `start_work_order`, `activate_work_order` | Exactly one registration each in `tools/registry/*`; no duplicates, no placeholders; schemas present in `input-schema-fallbacks.json` |

## Explicitly not run

- `bun test`, full `bun run check` chain, dispatcher/public-dispatcher probe, and any live model provider — all excluded by the prompt contract. No runtime success is claimed; committed artifacts are dated evidence only.

## Scope guardrails

No file under `src/`, `tests/`, catalogs, config, `lat.md/`, or `plan-prompt/` was modified. All output lives in `entity-readiness/equipment/skid-loader-blade/`.
