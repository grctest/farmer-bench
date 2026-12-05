# Findings and fixes — combine-settings-farmer

All findings are **source-verified** unless labelled otherwise. Historical IDs are leads only; statuses were re-derived from current source.

## V32-01 (High) — `harvest_field` combine settings are accepted but dropped on the live zoned harvest path

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (`:752-757`), routing at `:136-141`; parsing/bounds in the whole-field path at `:377-464`; schema `src/farmbench/tools/registry/field-work.ts:607-623`.
- **What:** the hand-written `harvest_field` schema admits `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` (and aliases), and `tests/harvest-context.test.ts:73-88` asserts validation accepts them. In single mode every opening field carries zones (`buildOpeningStripZonesForField`, `lat.md/crops.md`), so `createHarvestWorkOrder` routes to the zoned builder, whose `effectData` contains only `kind`, `cropId`, `use` and `trafficOverride`. The settings never reach settlement. The historical "unreachable at validation" framing is **not reproducible**; the current defect is silent discard after validation. Machine-level settings via `configure_machine` (`machinery-configure.ts:417-440`) still reach settlement (`crop-completion-harvest.ts:824`), so the persona is not fully blocked.
- **Why it matters:** the advertised per-order tuning levers are dead on the default path; an agent that tunes a harvest sees no effect and no rejection, which is materially misleading.
- **Fix:** extract the whole-field parsing into a shared `harvestEffectDataFromInput(input, stand)` and call it from both builders, so the zoned `effectData` carries every accepted setting (and the header/frost fields below).
- **Proposed positive regression:** on a two-zone field, harvest with `cylinderConcaveMm: 1`; the minted lot's `harvestReport.crackedGrainPct` is > 0 and its value is below an otherwise identical default-settings control.
- **Proposed negative regression:** on the same field with no settings, the lot has no rotor/cracked loss and full value.

## V32-04 (Medium) — Header override is ignored on zoned harvest

- **Where:** `registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (`:752-757`); whole-field handling `:279-318` and `:469`; dispatch gate `engine/scheduler/machine-capability.ts:905-936`.
- **What:** `headerId` and `mismatchOverride` are read only in the whole-field path. On a zoned field the header is never bound to the order and `headerMismatch` is never stamped, so the acknowledged-mismatch priced branch (`harvestToInventory`, `harvest.ts:842-849`) cannot be reached; an incompatible machine header is simply refused at dispatch. Historical V32-03 is resolved for the whole-field path only.
- **Why it matters:** the documented "force a mismatch and pay 18% + dockage" option is unavailable on the default field shape, and the agent has no priced alternative to a dispatch refusal.
- **Fix:** carry `headerId` and `headerMismatch` in the zoned effect (same shared helper as V32-01), or explicitly reject `mismatchOverride` on zoned fields with a code naming the supported path until it is implemented.
- **Proposed positive regression:** zoned harvest with a wrong-crop header plus `mismatchOverride: true` books an order carrying `headerMismatch`, and the lot settles with 18% less quantity and 5% dockage.
- **Proposed negative regression:** the same call without the override returns `IMPLEMENT_INCOMPATIBLE` and books nothing.

## V32-02 (Low) — Two combine-loss formulas guarded only by a stamp

- **Where:** `src/farmbench/engine/harvest.ts#combineLossFromSettings` (`:355`) used at `crop-completion-harvest.ts:821-838`; `src/farmbench/engine/machinery.ts#combineRotorLossPct` (`:1636`) and `#crackedGrainDockPct` (`:1665`) used at `machinery-system.ts:1507-1511`; guard `harvest.ts#hasCombineLossApplied` (`:41`) with the lot stamp at `crop-completion-harvest.ts:1319`.
- **What:** settlement and the Night pass compute the same physical loss with different code. The stamp prevents double counting, but the two formulas can drift and disagree for lots that only the Night pass sees.
- **Why it matters:** hidden divergence in a money-affecting calculation; the current double-count guard is verified (the prompt's historical V32-02 stays Low).
- **Fix:** have the Night pass call `combineLossFromSettings` (or a shared `combineLossOutcome(settings, price)` helper) and keep the stamp.
- **Proposed positive regression:** identical settings produce identical rotor/cracked values through both paths.
- **Proposed negative regression:** a lot already stamped `combineLossApplied` is skipped by the Night pass and its quantity/value do not change twice.

## V32-05 (Low) — `maturityAtCut` is persisted and invariant-checked but never consumed

- **Where:** `registry-work-order-harvest.ts:396-475`; `engine/scheduler/work-orders.ts:171`; `engine/state/invariants-foundation.ts:885`.
- **What:** the argument is parsed, bounded 0–1 by invariants, and stored on the effect, but no settlement or observation reads it (`grep` finds only these sites).
- **Why it matters:** an advertised-looking field that changes nothing; localized schema/helper drift.
- **Fix:** consume it in harvest moisture/loss estimation, or remove it from the schema and effect union.
- **Proposed positive regression:** `maturityAtCut: 0.8` shifts the estimated harvest moisture versus an unset control.
- **Proposed negative regression:** `maturityAtCut: 1.2` is rejected by the boundary/invariant.

## No Critical finding

No core-loop blocker, state corruption, harness crash, or money mint was found. The High finding is a dead advertised capability, not a crash or mint.
