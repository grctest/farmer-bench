# Findings and fixes — Potato harvester (2-row trailed) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### HARV-01 [Medium] no potato-lift contractor service

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery/hire-contractor.ts.

**Exact fix:** Expose a potato-lift contractor service as a fallback when the harvester is out of service.

**Positive regression scenario:** A grounded harvester can be substituted by a lift contractor.

**Negative regression scenario:** No fallback completes work for free when the machine is grounded.

### HARV-02 [Medium] full-store preflight is bushel-only

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt.

**Exact fix:** Use rootOccupancyCwt in the full-store preflight for cwt lots.

**Positive regression scenario:** A full root store refuses the lift order before digging.

**Negative regression scenario:** A cwt lot cannot bypass the bushel-only check.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **post-call invariants, lead-window refusal, crop-scope gate, COMMON-06/08: RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants + src/farmbench/tools/registry-work-orders.ts + machinery-logistics.ts#lay_up_machine`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
