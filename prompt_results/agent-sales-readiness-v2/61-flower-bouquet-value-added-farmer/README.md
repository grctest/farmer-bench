# Prompt: The flower-bouquet-value-added-farmer — sales readiness audit

Audit of the finished-flower value-added lens (bouquet/wreath/dried_flowers) for
`prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md`. Re-derived from
current source and fixed-seed dispatcher probes on 2026-12-30.

## Verdict

**All originally flagged defects are now implemented and verified.** The
finished-flower value-added loop works end-to-end: a bouquet line is buildable,
a graded cut-flower bunch lot processes into a kg-denominated
`processed_bouquet` lot that preserves the source florist grade and dated shelf
life, and the lot settles through `sell_product` (and, since the F-01 fix,
through `sell_direct` on direct channels) at the engine-published 4,200 c/kg
register price into real cash and buyer standing. Holding the lot past its
10-day shelf life produces the Night spoilage write-down and blocks the sale
with `EXPIRED_PRODUCT` instead of minting cash; the food-safety readout now
agrees (`saleBlock: "EXPIRED_PRODUCT"`), `dispose_expired_finished_good`
accepts the expiry boundary, the pending-expiry alert names `sell_product`, and
the held-source refusal is a clean registered `RESIDUE_HOLD_ACTIVE` domain code.

### Baseline audit verdict (pre-fix, preserved)

**Works end-to-end with named defects.** A bouquet line is buildable, a graded
cut-flower bunch lot processes into a kg-denominated `processed_bouquet` lot
that preserves the source florist grade and dated shelf life, and the lot
settles through the exposed `sell_product` tool at the engine-published
4,200 c/kg register price into real cash and buyer standing. Holding the lot
past its 10-day shelf life produces the Night spoilage write-down and blocks
the sale with `EXPIRED_PRODUCT` instead of minting cash, and forged caller
price args are echoed in `ignoredArgs` with identical balances.

The defects are on the agent-facing seams, not the core settlement:

- The observation/alert layer tells a finished flower lot to sell through
  `sell_direct`, which rejects every finished flower lot with `UNIT_MISMATCH`
  (florist_direct expects `bunch`; other channels reject ornamental lots). The
  working tool is `sell_product`.
- `process_value_added_batch` returns the unregistered result code
  `RESIDUE_HOLD_ACTIVE` for a held raw flower lot, which the dispatcher reports
  as `HARNESS_ERROR` instead of a clean domain rejection.
- `get_food_safety_status` reports `saleBlock: null` on an expired finished
  bouquet because it reads the forked `finishedGoodSaleBlock` helper (no expiry
  or source-herd withdrawal), while the live sale gate is `finishedGoodSaleGate`.

## Stage index

| Stage | Status |
|---|---|
| [1. Orientation](stage-1-orientation.md) | works, with alert misdirection |
| [2. Finishing lines](stage-2-finishing-lines.md) | works |
| [3. Grade preservation](stage-3-grade-preservation.md) | works for florist_a/b/c; cull refused at intake |
| [4. Published price](stage-4-published-price.md) | works |
| [5. Shelf life and spoilage](stage-5-shelf-life-and-spoilage.md) | works; readout gap |
| [6. Sale tool](stage-6-sale-tool.md) | works via `sell_product`; `sell_direct` is broken for finished flowers |
| [7. Caller price](stage-7-caller-price.md) | works (ignored and reported) |
| [8. Settlement and evidence](stage-8-settlement-evidence.md) | works |

Post-implementation (2026-12-31): the F-01 through F-05 defects recorded below
are fixed and verified — see
[Implementation status](findings-and-fixes.md#implementation-status). The stage
table above preserves the original audit-time statuses.

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Evidence classes

- `source-verified` — symbol, file and live caller chain checked in the current tree.
- `runtime-probed` — fixed-seed dispatcher run (`--seed 1` / `--seed 2`) with the
  observed ledger, inventory and standing deltas quoted in the stage document.

```sh
# fixed-seed dispatcher probes used for every runtime claim (seed 1 and seed 2)
SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
SEED=2 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe3.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe4.ts
```

## Scope

Only the finished-flower sales loop is audited: finishing lines, grade
preservation, published price, shelf life/spoilage, the sale tool, caller-price
handling and settlement evidence. Raw crop and livestock sale paths are only
touched where they gate a finished flower lot.

