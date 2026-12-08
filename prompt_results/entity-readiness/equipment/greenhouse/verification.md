# Greenhouse verification

## Method

- Source-first audit of `/workspace/farmer-bench` on 2026-12-07 using direct file reads and grep. No `lat` CLI, no semantic search, no `bun test`, no live model provider, no dispatcher probe.
- Each prompt-cited symbol was located in the current tree before being used. Where a symbol had moved or been split, the current module was followed instead.

## Sources read

- `src/farmbench/engine/greenhouse-climate.ts` (full)
- `src/farmbench/tools/registry/greenhouse.ts` (full)
- `src/farmbench/engine/protected-cultivation.ts` (full)
- `src/farmbench/engine/state/field-state.ts` (greenhouse seam), `state/invariants-extra.ts#assertGreenhouseState`
- `src/farmbench/engine/agronomy.ts` (harvest quality call site), `engine/transplants.ts` (transplant night)
- `src/farmbench/engine/infrastructure-assets.ts` (`applyStructureWeatherDamage`, `protectAssetsFromFlood`), `engine/events.ts` (callers)
- `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure`, `repairStructureToolEntries`)
- `src/farmbench/tools/registry/structures.ts` (structure sale), `engine/machinery.ts` (resale/auction)
- `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `engine/water-rights.ts`
- `src/farmbench/tools/registry/crop-animal-expansion.ts` (`build_protected_structure`)
- `src/farmbench/engine/labor-system.ts:510` (night caller)
- Design intent from the `lat.md` section names cited in the prompt (crops, crop-operations, weather, land-water, finance, marketing-channels, events-markets, scheduler, machinery-labor, tool-catalog, tool-domains, tool-plumbing).

## Evidence classes used

- **source-verified**: read directly from the current tree.
- **committed-artifact**: none relied on.
- **runtime-probed**: none.
- **historical**: none.

## Claims not verified

- Whether a fixed-seed 365-day greenhouse run reaches terminal state and is profitable. No run was performed.
- The exact economic magnitude of disease losses vs. beneficial releases.
- Whether the dispatcher accepts every `manage_greenhouse` argument alias end to end (source schema surface read, not executed).

## Runtime probes not performed

- No `bun test`, no full check chain, no public dispatcher call, no model provider. All runtime behaviour is marked "not re-probed".

## Prior-audit items checked and their status

The prompt's "Current implementation notes (post-remediation)" list:

| Item | Status in current source |
|------|--------------------------|
| COMMON-06 `recommendationId` in `buy_machine` | Resolved - `fallbackArgKeysFor` admits it (out of greenhouse scope, checked for consistency) |
| COMMON-08 lay-up no-op | Resolved - `lay_up_machine` returns explicit codes (out of scope here) |
| Invariants at effect/tick boundaries | Resolved - `assertStateInvariants` runs on post-invoke state from `runner/dispatcher.ts` |
| F-EQ-02 odometer in realism ruleset only | Resolved - `applyMachineOdometer` runs in the unconditional Night pass |
| Dormant disease/IPM and disposal seams | Resolved - `advanceGreenhouseNight` has a live Night caller (`labor-system.ts:510`) and `disableGreenhouseClimate` clears the seam |
| G2-02 degree-hour/cold-night disease term | **Still open** - reported as GH-M2; no runtime probe performed |

## Notes on uncertainty

- Line numbers cite the current tree at audit time; they may drift.
- The greenhouse water gap (GH-H1) is established by the absence of any water caller in the climate module and in `waterSystemStatus`; it is a source-level impossibility claim, not a runtime claim.

## Enhancement pass

Re-verified against the current tree; runtime still **not re-probed**.

- **Re-verified:** GH-H1 (`greenhouse-climate.ts:454-462`; `water-operations.ts:247-297`),
  GH-M1 (`greenhouse-climate.ts:317`, `:551-567`), GH-M2 (`registry/greenhouse.ts:234-241` vs
  `agronomy.ts:1664` / `greenhouse-climate.ts:265-289`), GH-M3
  (`registry/greenhouse.ts:112-213`; cash cost at `beneficials.ts:172-178`), GH-M4
  (`field-state.ts:57-85`; `transplants.ts:174,246-248`), GH-L1 (`field-state.ts:57-85`) and
  GH-L2 (`greenhouse-climate.ts:571-601` vs `registry/greenhouse.ts:133-156`).
- **Corrected nuance:** GH-M3's release action is not free - it posts a per-acre cash cost;
  only labour/work-order time is missing.
- **Not re-verified:** profitability, the economic magnitude of disease loss, and end-to-end
  dispatcher alias acceptance - all runtime questions.
- **Queries used:** grep for `advanceGreenhouseNight`,
  `greenhouseSettlementDiseaseFactor`, `releaseBeneficials`, `waterSystemStatus`, `cells`;
  reads of `greenhouse-climate.ts` (full), `registry/greenhouse.ts` (full),
  `beneficials.ts` 100-220, `water-operations.ts` 230-320, `transplants.ts` 160-320,
  `field-state.ts` 40-85.
- **Evidence classes:** all enhancement-pass claims source-verified; no committed artifact or
  runtime probe used.
