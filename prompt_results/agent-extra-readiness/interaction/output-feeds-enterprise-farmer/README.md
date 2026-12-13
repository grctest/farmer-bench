# Output-feeds-enterprise farmer - audit index

Prompt: `prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: one enterprise's output is minted once, consumed once and settled.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**PASS WITH FINDINGS - the named output-flow functions all have live tool
callers and the mint/consume/settle discipline mostly holds, with two real
gaps and two precision gaps.**

`processValueAddedBatch`, `processHarvestLot`, `applyDigestate`,
`convertFieldToEnergy` and `consumeInventoryQuantity` are all reachable through
registered tools and all mutate state with ledger settlement. The shared
consumption helper removes a lot when it is fully consumed, rejects
over-consumption, and pro-rates value - so there is no zero-quantity residue on
the processing paths, and once-keys/stamps prevent a second settlement of the
same digestate, energy, or batch output.

The gaps: `convert_field_to_energy` checks only the whole-field crop stand, so
a field whose *zones* (or perennial block) still carry a live crop can be
converted and its crop truth frozen on a field agronomy then skips. The
post-harvest line trims weight without posting the trimmed value, so the
inventory ledger and lot valuation diverge by the trim loss. Two readout gaps
remain in the value-added status and the graded-lot withdrawal attribution.

Severity counts: 0 Critical, 0 High, 3 Medium, 3 Low.

## Economic result

Not a profitability audit. Processing, digestate and energy all settle real
cash and real asset value, but whether the enterprises pay over a season was
not assessed. No model-provider run was made.

## Technical result (short form)

- Value added: `src/farmbench/engine/value-added-processing.ts:724-1009`
  (`processValueAddedBatch`), live via
  `src/farmbench/tools/registry/value-added-processing.ts:111-165`.
- Post-harvest: `src/farmbench/engine/postharvest.ts:433-650`
  (`processHarvestLot`), live via
  `src/farmbench/tools/registry/crop-animal-expansion.ts:105-130`.
- Diversified: `src/farmbench/engine/diversified-enterprises.ts:639`
  (`convertFieldToEnergy`), `1513` (`applyDigestate`), live via
  `src/farmbench/tools/registry/diversification.ts:235`, `392`.
- Consumption: `src/farmbench/engine/storage-logistics.ts:885-925`
  (`consumeInventoryQuantity`), 11 live call sites (stage 5).
- Mint-once guards: value-added batch count and per-day capacity
  (`value-added-processing.ts:770-790`, `889-960`), biogas once key
  (`diversified-enterprises.ts:1227-1255`), energy once keys (`855-950`),
  digestate per-field-day stamp (`1513-1545`), graded-lot re-run guard
  (`postharvest.ts:456-470`).

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. Batch rules forbid running the app, dispatcher probes
  or the full check chain, so runtime behaviour is marked "not re-probed".
  Fixed setup for any future probe: `--seed 1`, standard realism ruleset,
  365 days; build one processing line, process a harvest lot, settle digestate,
  convert a field, then reconcile inventory lots against cash.
- historical: prior reports in this folder were not copied.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Source lots, outputs, quantities visible first | 1 |
| [02-value-added-processing.md](02-value-added-processing.md) | `processValueAddedBatch` | 2 |
| [03-specialty-post-harvest.md](03-specialty-post-harvest.md) | `processHarvestLot` | 3 |
| [04-diversified-sinks.md](04-diversified-sinks.md) | `applyDigestate`, `convertFieldToEnergy` | 4 |
| [05-inventory-consumption.md](05-inventory-consumption.md) | `consumeInventoryQuantity` | 5 |
| [06-no-double-mint.md](06-no-double-mint.md) | Output vs source, reprocessing | 6 |
| [07-zero-quantity-residue.md](07-zero-quantity-residue.md) | Phantom lots after settlement | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Probe evidence or cosmetic | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes, regressions | all |
| [verification.md](verification.md) | What was read, what was not run | - |
