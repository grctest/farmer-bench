# Findings and fixes — Lime-capable spreader (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### LIME-01 [Medium] 400 kg hopper capacity is a weight stamp, not a per-pass tonnage cap

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG.

**Exact fix:** Enforce the hopper capacity as a per-pass tonnage ceiling in the lime handler.

**Positive regression scenario:** A ton order above capacity is refused; at/below capacity succeeds.

**Negative regression scenario:** A caller cannot exceed the 400 kg per-pass cap.

### LIME-02 [Medium] stale-lime / pH-sufficiency status published but not a hard booking gate

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING.

**Exact fix:** Make expectedPhDelta/pH ceiling a hard pre-consumption booking gate.

**Positive regression scenario:** A sufficient-pH field is refused before tons are spent.

**Negative regression scenario:** No tons are consumed on a refused booking.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **lime-kit and pre-consumption pH disclosure: RESOLVED.** Closed by `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING (LIME_SPREADER_REQUIRED, expectedPhDelta and workingWidthM returned before spend)`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
