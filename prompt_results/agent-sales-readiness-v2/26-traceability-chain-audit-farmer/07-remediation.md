# Stage 7 — Remediation

## Scope

Can the agent repair custody gaps before sale and recover the value?

## What the tools can change

- `record_chain_audit` writes a `state.chainAudit` row. `traceabilityComplete`
  does **not** read `state.chainAudit` — it reads lot fields (`seedLotId`,
  `processedFromLotId`, `seedLot`, `harvestReport`, `origin`/`origin.herdId`).
  So calling the audit tool cannot repair lot lineage.
- No public tool writes the lot lineage fields after creation. The only
  producers are harvest (`harvestToInventory` with `harvestReport`), animal
  processing (`process_livestock`/`animal-care` with `origin`), livestock
  purchase (`buy_livestock` with `origin`), and processing
  (`process_value_added_batch` creating an output lot with
  `processedFromLotId`).
- `file_log_entry` appends to the operations log but does not alter any lot.
- `manage_livestock action=inspect` (the `enablingTool` named by
  `TRACEABILITY_INCOMPLETE`) does not add lineage.

## Recovering an untraceable lot

| Lot type | Can lineage be repaired? | Evidence |
|---|---|---|
| Grain harvested in-season | n/a — harvest already writes `harvestReport`, so it is traceable | `harvestToInventory` / `crop-completion-harvest.ts` |
| Eggs / milk / meat from herds | traceable at creation via `origin.herdId` | `species-husbandry.ts:441`, `registry-livestock.ts:2044`, `animal-care.ts:1543` |
| Honey (`honey_extracted`) | **No** — harvest writes no `origin`; even a fabricated origin would not satisfy the neighbour gate's farm-level audit | probe `HONEY_LOT`, `HONEY_NEIGHBOUR` |
| Fabricated / legacy untraced lot | **No public repair tool** | probe `SELL_EGGS traced=false` returns `TRACEABILITY_INCOMPLETE` with `enablingTool: "manage_livestock action:inspect"` |
| Processed goods | Only if a traceable source lot exists and `process_value_added_batch` is used (sets `processedFromLotId`) | `value-added-processing.ts:685` |

## Fixed-seed evidence (`--seed 1`)

- `probe-sale-and-residue.ts#HONEY_LOT`: a real-harvest-shaped honey lot starts
  `traceableBefore: false`; `record_chain_audit(apiary-season/harvest-sell)`
  stores `missing`; `traceableAfter: false`; `sell_product` then returns
  `TRACEABILITY_INCOMPLETE` with `cashDelta: 0`. The suggested tool cannot
  repair the lot.
- `probe-sale-and-residue.ts#SELL_EGGS`: the untraced eggs lot's refusal names
  `manage_livestock action:inspect`, a read-only inspection action that cannot
  set `origin`.
- `probe-chain-audit-loop.ts#AUDIT_NO_EVIDENCE`: an asserted audit completion
  without matching work is stored as `missing`.

## Verdict

**Remediation is missing for lot lineage.** Custody gaps reported as
`TRACEABILITY_INCOMPLETE` cannot be cured through the public surface for honey
or pre-existing untraced lots; the only claimed path is a non-mutating
inspection or the audit tool that does not touch lot fields.

See finding F2 in [findings-and-fixes.md](findings-and-fixes.md).

