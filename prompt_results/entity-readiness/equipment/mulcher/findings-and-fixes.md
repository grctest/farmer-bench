# Findings and fixes — Mulcher (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### MULCHER-M-01 [Medium] residue-incorporation calibration debit has no settlement consumer

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-completion.ts.

**Exact fix:** Wire the mulcher calibration debit into the live completion authority so overdue residue incorporation changes persisted establishment.

**Positive regression scenario:** An in-date mulch earns the full +2.5% establishment leg; an overdue mulch loses it.

**Negative regression scenario:** A caller calibration label cannot override the persisted stamp.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **MULCHER-CALIBRATION-KIND / TERMINATE-COVER-LOOP / MULCH-BONUS: RESOLVED.** Closed by `CALIBRATION_KINDS includes mulcher; src/farmbench/engine/crop-completion.ts applies the +2.5% mulch-before-till establishment leg`.
- **auction-fee: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#auctionSettlement`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 6.
