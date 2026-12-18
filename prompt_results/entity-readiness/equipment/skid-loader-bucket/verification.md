# Verification — skid loader bucket (`skid_loader_bucket`)

## Evidence classes

| Class | Used for |
|---|---|
| **source-verified** | Registration, handlers, engine mutations, constants, gates, invariants read from current `src/` |
| **committed-artifact** | `src/farmbench/catalog/data/equipment.json` row and checked-in `lat.md/`/`CHANGELOG.md` statements |
| **runtime-probed** | Nothing in this pack |
| **historical** | Prior report finding IDs and prompt caveats, used only as leads |

Every material claim in the stage documents carries one of these labels. Source-derived arithmetic (e.g., used NAV = 32,625c) is **source-verified** arithmetic, not a proof that a dispatcher path succeeds.

## Persona, seed, ruleset, opening scenario, horizon

- Persona: full-season agent whose machine asset is the `skid_loader_bucket` attachment.
- Seed: `3` (committed reference-year / fallback seed in `lat.md/scoring.md`) — recorded for provenance only; not executed.
- Ruleset: `standard`. Opening scenario: committed opening farm (`src/farmbench/engine/scenario.ts` — 10,000,000c cash, starting fleet, structures at condition 60–80, so a real construct target exists).
- Horizon: 365 days / 4 phases / 1,460 ticks; 4-phase clock and work-order lifecycle per `lat.md/simulation.md`, `lat.md/scheduler.md`.

## What was read

Design docs (non-test Markdown directly under `lat.md/`, per prompt section 1): `machinery-labor.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `environmental-systems.md`, `land-water.md`, `finance.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus `README.md` and `CHANGELOG.md`. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were treated as the current implementation map; `plans/` and `deferred/` were not used to establish status. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

Pack-specific source inspected (current `src/`):

- `src/farmbench/catalog/data/equipment.json` (`skid_loader_bucket` 441–468; `skid_loader` 412–439; blade/forks 470–526)
- `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`, `validateMachine`, `assertOperationCoverage`)
- `src/farmbench/engine/equipment-acquisition.ts` (`buyMachine`, `sellMachine`, `leaseMachineCostCents`, owner hours)
- `src/farmbench/engine/machinery.ts` (`checkMachineConfigure`, `applyMachineWear`, `weatherWearMultiplier`, `machineGrounded`, `GROUNDED_CONDITION`, `breakdownHazard`, `repairQuoteCents`, `resaleValueAtCondition`, `realisticResaleValueCents`, `machineSaleQuoteCents`, `auctionSettlement`, `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, fuel/odometer helpers)
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`
- `src/farmbench/engine/machinery-system.ts` (`createMachinerySystem` wear/fuel/breakdown pass, `applyMachineOdometer`, `applyMachineLayUp`, `FALLBACK_BURN_L_PER_H`, `MACHINE_LAY_UP_COST_CENTS`)
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/index.ts` (`postWorkOrderCosts`, completion call, `construct` specialty)
- `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#ATTACHMENT_CONSTRUCT_SUITABILITY`, `#loaderOverloadWearUpliftPct`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
- `src/farmbench/engine/scoring.ts#computeNav`, `#NAV_BUCKET_BASES`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `machinery-repair.ts`, `scheduler.ts`, `registry-work-orders.ts`, `schema-extras.ts`
- `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `registry-types.ts#TOOL_ARG_ALIASES`, `input-schema-fallbacks.ts#fallbackArgKeysFor`/`#DEALER_HANDLER_ARG_KEYS`
- `src/farmbench/engine/scenario.ts` (opening state); `src/farmbench/engine/finance.ts`/`lender.ts` (lien gate via imported helpers)

Historical leads consulted but not used as status evidence: the prior pack in this folder and the prompt's "Current implementation notes (post-remediation)".

## Probes

None. No fixed-seed dispatcher probe was authorized or executed; per the operator instruction, runtime behavior was **not re-probed**. All dynamic-path claims are static file/symbol evidence only.

## Source-derived checks performed (no execution)

- Used-bucket acquisition NAV: `round(150000 × 0.58) = 87000`; `wear = 2000/5000 = 0.40`; `age = floor(2000/1000) = 2 → 0.10`; haircut `0.25`; `87000 × 0.5 × 0.75 = 32625c`.
- Immediate auction net (new): `150000 × 0.75 × 0.97 − 15000 ≈ 94125c`. Immediate auction net (used): `32625 × 0.97 − 15000 ≈ 16646c`.
- Configure switch: `0.5 h × 8 kph = 4 km`. Service clocks: 100 h / 500 km. Cold-start risk: 0.25 for summer diesel in a freeze. Lay-up cost: 8,500c. Construct gain: 10 points.

## Limits

- Source inspection proves registration, wiring, arithmetic and guard structure; it cannot prove that a seeded dispatcher path succeeds or that a season is profitable.
- Economic conclusions are arithmetic over published catalog/engine constants, not a profitable seed; they are reported separately from technical support as the prompt requires.
- The prompt caveat that SLB-02 "remains Medium" is superseded by current source (configure-before-bind is permitted); this is recorded in "Resolved since prior audit" rather than reported open.
- The prompt caveat that no runtime probe was performed is confirmed here.

## Report structure

One document per prompt section-3 stage (1–10), `README.md` index, `findings-and-fixes.md`, `verification.md`. The prior pack's two extra stage files (`11-*` and `12-*`) were stale under the 12-stage skeleton and were removed; the prior `01`–`10` files were overwritten with prompt-aligned stages.

Findings: Critical 1, High 0, Medium 3, Low 1; runtime-probed 0.

Back to the [pack index](README.md).
