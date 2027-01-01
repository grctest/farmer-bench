# Prompt: The output-feeds-enterprise farmer

Audit of the narrow systems lens **"one enterprise's output is minted once, consumed
once and settled"** for `prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md`.

Method: read the specified design docs (`lat.md/crop-operations.md`,
`lat.md/enterprise-economics.md`, plus `lat.md/simulation.md`, `lat.md/invariants.md`,
`lat.md/state-model.md`, `lat.md/provenance-integrity.md` and `README.md`), traced every
live caller, and executed fixed-seed `--seed 1` dispatcher probes (short fixtures,
because a full 365-day live dispatcher year is impractical in this environment).

## Verdict

**Ready.** All findings identified by the 2026-12-29 audit have been implemented and
verified against the current tree (see [findings-and-fixes.md](findings-and-fixes.md
"Implementation status")). The mint-once / consume-once / settled mechanics remain live
at `--seed 1` for value-added batches, specialty post-harvest, field-to-energy, biogas
digestate, energy contracts and inventory consumption, and the agent-facing defects are
closed: engine refusals now surface as registered domain codes instead of
`HARNESS_ERROR`, source-herd provenance survives source-lot removal across processing and
grading, `process_value_added_batch` returns the minted `outputLotId`, the biogas
settlement day gate and digester-status next-action readout are enforced, grade
write-downs are posted to the ledger, and reflection-window refusals name `end_day`.
The only remaining limitation is the committed seed-1 year-scale reference artifact
(`harvestedCropLots: 0`), which was not regenerated because reference/golden
regeneration is explicitly out of scope for this pass (see
[verification.md](verification.md)).

- Evidence classes: `source-verified`, `caller-verified`, `runtime-probed` (`--seed 1`),
  plus post-fix regression tests in `tests/unit/output-feeds-enterprise-fixes.test.ts`.
- Full-year limitation recorded in [verification.md](verification.md).

## Stage documents

- [01-orientation.md](01-orientation.md) — observation tools expose source lots, lines, batches and outputs before transformation.
- [02-value-added-processing.md](02-value-added-processing.md) — `processValueAddedBatch` consumes one raw lot once and mints one settled output.
- [03-specialty-post-harvest.md](03-specialty-post-harvest.md) — `processHarvestLot` mints one graded lot, clears the source, refuses a second pass.
- [04-diversified-sinks.md](04-diversified-sinks.md) — `convertFieldToEnergy`, `applyDigestate`, `settleBiogasRevenue`, `settleEnergyContracts`.
- [05-inventory-consumption.md](05-inventory-consumption.md) — `consumeInventoryQuantity` decrements real balances once and rejects over-draws.
- [06-no-double-mint.md](06-no-double-mint.md) — source cannot be reprocessed; output cannot be re-sold; sale-gate parity; provenance seam.
- [07-zero-quantity-residue.md](07-zero-quantity-residue.md) — no zero-quantity residue after full or partial processing.
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — observable evidence at seed 1 and the year-scale reference limitation.

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) — anchors, caller chains, probe inventory and limitations.

## Probes

Fixed-seed probes and JSON output live in `probes/`:

| Probe | Entry point | JSON |
|---|---|---|
| 01 orientation | `probe-01-orientation.seed1.ts` | `probe-01-orientation.seed1.json` |
| 02 value-added | `probe-02-value-added.seed1.ts` | `probe-02-value-added.seed1.json` |
| 03 post-harvest | `probe-03-postharvest.seed1.ts` | `probe-03-postharvest.seed1.json` |
| 04 diversified | `probe-04-diversified.seed1.ts` | `probe-04-diversified.seed1.json` |
| 05 inventory consumption | `probe-05-inventory-consumption.seed1.ts` | `probe-05-inventory-consumption.seed1.json` |
| 06 no-double-mint/gates | `probe-06-no-double-mint.seed1.ts` | `probe-06-no-double-mint.seed1.json` |
| 07 loop reconciliation | `probe-07-loop-reconciliation.seed1.ts` | `probe-07-loop-reconciliation.seed1.json` |

Run any probe with `bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/<file>.ts`.

## Provenance of edits

This pass overwrote the prior stub reports in this directory. It did not modify `src/`,
tests, catalogs, config or `lat.md/`. Probe fixtures (added inventory lots, built lines,
and clock jumps to published settlement days) are documented in each probe file and are
not claims about an unfixtured opening state.

