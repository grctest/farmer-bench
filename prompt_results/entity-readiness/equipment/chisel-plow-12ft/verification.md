# Verification — Chisel plow (12 ft)

## Method

- Direct reads and greps of the current source tree under `/workspace/farmer-bench/src/farmbench` (the `lat` CLI is not installed; semantic search was not used).
- Read the prompt and the shared brief; did not read `plans/` or `deferred/` to establish status.
- No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

- `catalog/data/equipment.json` (machine row and starting fleet), `catalog/equipment.ts`.
- `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/tillage-policy.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`.
- `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry/field-work.ts`.

## Evidence classes used

- **source-verified** for every code claim.
- **committed-artifact** not used (no dated artifacts consulted).
- **runtime-probed** not used.
- **historical** not used to establish current status.

## Claims not verified

- Any runtime behaviour of the dispatcher, scheduler or ledger.
- Economic viability of the plow over a fixed-seed year.
- Whether a second-buy exploit is reachable in a real opening state (source shows the bypass; no probe).
- Whether the automatic lay-up actually finds a covered shed in the opening scenario.

## Runtime probes not performed

No probe was authorised. Seed/ruleset/scenario/horizon were recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| COMMON-01 second buy not refused | **Open** for starting-fleet ids (CP-01) |
| CAP-OBS width/acres absent from equipmentCatalog | **Appears resolved**: `get_machinery_status` projects `workingWidthM`, `workingSpeedKph`, `acresPerHour` (`tools/registry/machinery.ts:681-684`) |
| COMMON-06 recommendationId schema | Resolved per prompt; not re-litigated |
| COMMON-08 lay-up silent no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer only in realism | Resolved: unconditional Night pass |
| Depth-calibration seam | Resolved: `cultivator_depth` consumed in completion |

## Enhancement pass

Re-verified with read/grep only (no bash, tests, harness, model provider or lat CLI):

- CP-01: starting-fleet bypass still present (`machinery.ts:602-614`), call sites now `:952`
  (buy) and `:1731` (lease), and `chisel_plow_12ft` is in `starting_fleet`
  (`equipment.json:1051`). Confirmed; line numbers updated.
- CP-02: tankless/non-eligible skip at `machinery-system.ts:2557-2562`. Confirmed.
- CP-03: `COLD_WEAR_MULTIPLIER = 4` at `machinery.ts:181`, used at `machinery-system.ts:450`.
  Confirmed.
- CP-04: `TILLAGE_SYSTEM_CONFLICT` payload lacks `enablingTool`
  (`registry-work-orders.ts:531-540`). Confirmed.
- CP-05: no six-night cap; attenuation at `machinery-system.ts:2574-2582`. Confirmed.
- NEW-01: null `working_speed_kph` means travel uses 8 kph (`machinery.ts:782`) but the planner
  uses 6 kph (`registry-work-orders.ts:373`), and no `acres_per_hour` overrides the plan.

Could not be re-verified: dispatcher/scheduler/ledger runtime behavior, economic viability, and
whether the second-buy path is exercised in a real opening state. Runtime not re-probed.

Queries: greps for `chisel_plow_12ft|duplicateEquipmentAcquisition|COLD_WEAR_MULTIPLIER|
machineColdExposureLossPct|TILLAGE_SYSTEM_CONFLICT|working_speed_kph|PUBLISHED_WORK_SPEED_KMH|
FALLBACK_TRAVEL_SPEED_KMH`, then direct reads of `equipment.json` (300-328, 1001-1060),
`machinery.ts` (160-200, 580-615, 760-801, 940-975, 1695-1735), `machinery-system.ts`
(2529-2608), `registry-work-orders.ts` (360-390, 500-570, 950-997).

Evidence-class summary: source-verified only; no committed-artifact, runtime-probed or
historical claims added.
