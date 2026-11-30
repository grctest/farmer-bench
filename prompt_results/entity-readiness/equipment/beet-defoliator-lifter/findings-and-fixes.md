# Findings and fixes — Beet defoliator + lifter set (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### BEET-01 [Medium] 0.8 co-op fallback is not a hard contract gate

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery/hire-contractor.ts.

**Exact fix:** Make the co-op lifting fallback a hard, priced booking gate.

**Positive regression scenario:** A booked co-op lift is honoured at the agreed rate.

**Negative regression scenario:** No co-op fallback completes work for free.

### BEET-02 [Medium] full-clamp preflight covers bushel lots only

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt.

**Exact fix:** Extend full-clamp preflight to root/cwt lots via rootOccupancyCwt.

**Positive regression scenario:** A full clamp refuses the lifting order before work.

**Negative regression scenario:** No cwt lot bypasses the preflight.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **beet lifting-window refusal: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#EQUIPMENT_LIFTING_CROP / #liftingWindowRefusal returns OUTSIDE_LIFTING_WINDOW at buy and lease`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
