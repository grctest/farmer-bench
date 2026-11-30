# Findings and fixes — `skid_loader_bucket` (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### SLB-02 [Medium] configure-before-bind workflow refused

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery-configure.ts / src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction.

**Exact fix:** Permit configure-then-bind for the attachment selector before the construct gate.

**Positive regression scenario:** Configure then bind succeeds and completes construction once.

**Negative regression scenario:** A refused configure rolls back without cash/inventory change.

### SLB-03 [Medium] entity economics and repeatability not evidenced

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction.

**Exact fix:** Idempotent construct completion; fixed-seed economics remain source-derived only.

**Positive regression scenario:** A second construct call does not double-post cash.

**Negative regression scenario:** No runtime season is claimed; economics reported as unmeasured.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **SLB-01 (was High) and SLB-DOC repair-basis drift: RESOLVED.** Closed by `attachment selectors reach the construct gate; repair basis cites the current symbol`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
