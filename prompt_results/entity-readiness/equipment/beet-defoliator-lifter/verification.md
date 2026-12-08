# Verification - Beet defoliator + lifter set

## Method

Source-first audit: read the prompt, then the current catalog row and every named engine/tool symbol in the tree; follow each helper to a production caller before treating it as an implemented loop. No source, test, catalog, config or lat.md file was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json` (the entity row and starting fleet), the relevant `crop` catalog JSON, `src/farmbench/catalog/equipment.ts`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `crop-quality.ts`, `harvest.ts`, `storage-logistics.ts`, `infrastructure-assets.ts`, `scheduler/machine-capability.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-harvest.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/engine/state/invariants.ts`, `runner/dispatcher.ts`, `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`.
- lat.md design docs (machinery-labor, scheduler, crops, crop-operations, finance, events-markets, tool-catalog, tool-plumbing, land-water, weather, marketing-channels).

## Evidence classes used

- **source-verified** - read directly from the current tree.
- **committed-artifact** - catalog JSON / doc comment.
- **historical** - prior audit notes quoted as context only.
- **runtime-probed** - none: no runtime probe was performed.

## Claims not verified

- Any claim about dispatcher success, profitability or a full-season outcome: these need a seeded run.
- Economic viability for this entity: not established from one seed or the reference.
- BL3-01 (Low after re-grade) remains open as prompt drift: Sugar beet is not hard-gated on a co-op contract, and the 0.8x fallback is documented intent.
- BL3-02 (Low after re-grade) remains open: the harvest BIN_FULL preflight covers bushel lots only; root storage is gated at assignment, not at harvest.

## Runtime probes not performed

No `bun test`, full check chain or live model provider was run; no fixed-seed public-dispatcher probe was authorised. Runtime behaviour is marked "not re-probed" throughout.

## Prior-audit items checked

| Item | Status | Current evidence |
|---|---|---|
| COMMON-06 (recommendationId absent from buy_machine schema) | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts` line 946 admits `recommendationId` with the snake_case alias. |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved | `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL and posts one 8,500 c line (`registry/machinery-logistics.ts` 1394-1470). |
| Invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| F-EQ-02 (odometer only in realism ruleset) | Resolved | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (every phase). |
| COMMON-03 alias / lead-window refusal / [crop] scope gate | Resolved | `latePlantingWindowVerdict`, `liftingWindowRefusal`, CROP_SCOPE_MISMATCH are live in `registry/machinery.ts` and `scheduler/machine-capability.ts`. |
| BEET-01 / BEET-02 | Still open (Low after re-grade) | 0.8x co-op fallback is documented intent, not a hard gate; full-clamp preflight is bushel-only but root storage is capacity-gated at assignment. |

## Uncertainty

Line numbers cite the current tree at audit time. Shared-engine findings (cold wear multiplier, six-night cap) apply to the whole fleet and are reported per entity with the same location.

## Enhancement pass

Re-verified with read/grep only (no bash, tests, harness, model provider or lat CLI):

- BL3-01: `CONTRACT_DISCOUNTED_CROPS` includes sugar_beet, `CONTRACT_SALE_STRICT_CROPS` is only
  potato/pumpkin, and the source comment says the fallback is intentional
  (`timing-curves.ts:1034-1091`, `market-sale-paths.ts:655-657`). Re-graded Medium -> Low; fix
  retargeted to the prompt.
- BL3-02: `expectedLotBushels` is null for root lots (`crop-completion-harvest.ts:455-477`) and
  the lot is appended unassigned (`:1552-1557`); `findOrCreateRootStructure` gates assignment
  and auto-builds or refuses (`tools/registry/storage.ts:259-311`). The over-run claim was
  wrong; re-graded Medium -> Low.
- BL3-03: `working_speed_kph` is null (`equipment.json:899`); travel fallback 8
  (`machinery.ts:782`) vs planner fallback 6 (`registry-work-orders.ts:373`). Scope corrected.
- BL3-04: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), used at `machinery-system.ts:450`.
  Confirmed.
- BL3-05: `applyMachineColdExposure` has no six-night guard; attenuation at
  `machinery-system.ts:2574-2582`. Confirmed, shared with the bulk-milk-tank and chisel-plow
  reports.

Could not be re-verified: dispatcher success, profitability, or any 365-day outcome. Runtime
not re-probed.

Queries: greps for `sugar_beet|CONTRACT_|spot_fallback|rootOccupancyCwt|working_speed_kph|
COLD_WEAR_MULTIPLIER|machineColdExposureLossPct|USED_MACHINE_CONDITION`, then direct reads of
`timing-curves.ts` (1010-1107), `market-sale-paths.ts` (625-674), `crop-completion-harvest.ts`
(430-509, 1450-1569), `storage-logistics.ts` (220-279, 730-790), `tools/registry/storage.ts`
(235-315), `machinery.ts` (160-200, 760-801, 1500-1542), `machinery-system.ts` (2529-2608),
`equipment.json`, and `registry-work-orders.ts` (360-390, 950-997).

Evidence-class summary: source-verified only; no committed-artifact, runtime-probed or
historical claims added.
