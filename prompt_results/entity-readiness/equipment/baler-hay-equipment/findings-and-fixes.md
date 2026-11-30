# Findings and fixes — Baler + hay equipment (`baler_hay_equipment`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### BALER-CAL-DEAD [High] baler calibration quality debit has no live settlement consumer

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion.

**Exact fix:** Wire the baler calibration-overdue debit into the live completion/settlement authority at src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion so a stale calibration changes graded inventory or lot value.

**Positive regression scenario:** An in-date baler completion yields a full-value lot; an overdue completion yields a persisted reduced-value lot.

**Negative regression scenario:** A caller-supplied calibration label cannot override the persisted stamp and no completion posts twice.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **bale/forage loop: RESOLVED.** Closed by `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion settles wood-hay and straw-bedding graded inventory`.
- **auction-fee: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#auctionSettlement / #AUCTION_RELIST_COST_CENTS:1438`.

## Finding count

Open: Critical 0 / High 1 / Medium 0 / Low 0 (1 total). Resolved: 6.
