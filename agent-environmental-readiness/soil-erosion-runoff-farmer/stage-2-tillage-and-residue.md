# Stage 2 — Tillage and residue choices

**Do tillage policy and residue cover set the erosion baseline for the season, and can an agent reach them?**

## Intended design

[[lat.md/crops#Crops and soil#Tillage strategy and field plans]] says `[[src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES]]` publishes per-system fuel, erosion, residue and compaction multipliers, `tillagePolicyFor` reads `tillageSystem` from `FieldState`, and tools `set_tillage_system`, `record_crop_plan` and `get_field_budget` expose the seam. The persona should be able to pick no-till/strip-till to cut erosion on a sloping field.

## What works

- **`set_tillage_system` is exposed and mutates real state.** The tool is registered (`src/farmbench/tools/registry/field-work.ts:1167-1186`, `order: 24.5`, phase `M/A/E`), validates the system with `isTillageSystem`, and writes `fields[index] = { ...field, tillageSystem: system }`. Its fallback schema carries `fieldId`/`field_id` and `system`/`tillageSystem` (`input-schema-fallbacks.json`, key `set_tillage_system`), so a native tool-caller can actually send the arguments. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **The policy table is real.** `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:23-60`) defines `conventional` (erosion 1.0, residue retention 0.5), `reduced` (0.7 / 0.65), `strip_till` (0.5 / 0.75), `no_till` (0.25 / 0.9), `ridge` (0.6 / 0.7), each with fuel and compaction multipliers. `tillagePolicyFor` (`:68-72`) defaults to conventional, keeping legacy runs unchanged.
- **Per-tick settlement is real.** `tillagePolicySettlement` (`tillage-policy.ts:136-159`) slowly decays residue and relieves compaction according to the policy, and the agronomy tick writes those into `field.residueKgHa`/`field.compaction` (`agronomy.ts:854-857,873-880`). A `till` work order on a no-till field is refused with `NO_TILL_FORBIDS_TILL` (`src/farmbench/tools/registry-work-orders.ts:190-194`; `TILLAGE_FORBIDDEN_OPERATIONS` at `tillage-policy.ts:74-83`), so the policy also constrains operations.
- **It reaches the erosion baseline.** The `erosionMultiplier` is applied at `agronomy.ts:836` (`* tillagePolicyFor(field).erosionMultiplier`) and residue feeds both the erosion protection term (`agronomy.ts:835`) and the crude `coverPct` (`agronomy.ts:691-693`). No-till genuinely lowers the computed `erosionLossKgHa`.

## What is broken / uncalibrated

- **Cover is a constant, not a management readout.** `coverPct = (field.cropStand === undefined ? 0.1 : 0.6) + min(0.2, residueKgHa / 20000)` (`agronomy.ts:691-693`). A living cover crop, standing cash crop, and residue are collapsed to two fixed values; the interpreted cover is not read from intercrop/cover-crop state. The `residueKgHa / 20000` divisor means the cover bonus only reaches its 0.2 cap at 20,000 kg/ha residue, far above typical retained residue, so residue barely moves cover.
- **"Annual rain" is a per-tick synthetic.** `annualRainMm: 900 + localWeather.precipMm * 10` (`agronomy.ts:833`) is recomputed on every tick from one field's per-tick precipitation, not accumulated over the season. Erosion is therefore a fluctuating annual-rate snapshot, not a cumulative soil loss. [[lat.md/crops#Crops and soil#Soil]]
- **Erosion rate is overwritten, never integrated.** The computed value is simply written to `field.erosionLossKgHa` each tick (`agronomy.ts:870`); nothing accumulates it into a season total or subtracts soil mass.
- **The lever is invisible before damage.** Nothing in stage 1's observation tells the agent that no-till changes this number; the tool description on `set_tillage_system` mentions "erosion on later till passes" but no observation echoes the resulting rate.
- Minor: `get_field_budget`/`record_crop_plan` exist (`input-schema-fallbacks.json` keys, budget logic `src/farmbench/engine/crop-plan.ts`) but are caller-assumption records, not state-derived conservation economics; this persona does not set a fertilizer rate band, so they are not part of the erosion edge. [[lat.md/crops#Crops and soil#Tillage strategy and field plans]]

## Verification notes

Sources opened: `src/farmbench/engine/tillage-policy.ts:23-60,68-72,74-83,136-159`, `src/farmbench/tools/registry/field-work.ts:1167-1186`, `src/farmbench/tools/registry-work-orders.ts:190-194`, `src/farmbench/engine/agronomy.ts:691-693,830-837,854-857,873-880`, `src/farmbench/tools/input-schema-fallbacks.json`. No runtime probe (EIO on `src/farmbench/cli.ts`).

## Fix pointer

F-08 (calibrate cover/rain inputs and make erosion auditable) and F-04 (surface the lever) in [findings-and-fixes.md](findings-and-fixes.md).
