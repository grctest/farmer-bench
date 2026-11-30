# Findings and fixes — Stone picker (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### STONE-01 [Medium] stone affects harvest dockage/damage, not potatoBlightQuality

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop / src/farmbench/engine/pests.ts.

**Exact fix:** Apply the stone factor to the persisted quality/dockage outcome that the crop actually consumes.

**Positive regression scenario:** Picking stone reduces dockage on the graded lot.

**Negative regression scenario:** A caller stone label cannot fabricate a quality improvement.

### STONE-02 [Low] below-ceiling gate skipped when stoneLoad is undefined

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry-work-orders.ts.

**Exact fix:** Default a missing stoneLoad from persisted field state before the BELOW_STONE_CEILING check.

**Positive regression scenario:** An omitted stoneLoad still honours the ceiling refusal.

**Negative regression scenario:** No undefined load bypasses the gate.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **COMMON-03 alias, post-call invariants, BELOW_STONE_CEILING refusal: RESOLVED.** Closed by `src/farmbench/tools/registry-work-orders.ts + src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 1 (2 total). Resolved: 5.
