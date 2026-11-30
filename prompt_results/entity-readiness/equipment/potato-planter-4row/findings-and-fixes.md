# Findings and fixes — Potato planter (4-row) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### PLANTER-01 [Low] published order rate is catalog ac/h; condition scaling applied later by scheduler

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry-work-orders.ts / src/farmbench/engine/scheduler.

**Exact fix:** Document the two-stage rate or publish the condition factor at order time.

**Positive regression scenario:** The published rate matches the scheduled acres after scaling.

**Negative regression scenario:** A caller rate cannot override the catalog/scheduler rate.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **COMMON-03 alias, post-invoke invariants, lead-window refusal and [potato] CROP_SCOPE_MISMATCH: RESOLVED.** Closed by `src/farmbench/tools/registry-work-orders.ts + src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Finding count

Open: Critical 0 / High 0 / Medium 0 / Low 1 (1 total). Resolved: 5.
