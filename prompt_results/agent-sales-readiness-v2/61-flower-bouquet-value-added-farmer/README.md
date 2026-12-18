# 61 - The flower-bouquet-value-added farmer

Audit of the bouquet/wreath finished-good lens of FarmBench: a published price, a bounded shelf life, a preserved source grade and spoilage rejection, played through the public tool surface on a fixed seed.

## Verdict

**Works with defects - not season-proven.** The bouquet/wreath/dried-flower lines are real entries in `PROCESSING_LINES`, a batch consumes a raw flower bunch lot, inherits its florist grade, books a dated shelf life, posts real labour/energy cash, and `sell_product` settles the finished lot from the engine register with the grade haircut. Caller prices are ignored and reported. Expiry blocks the sale and the Night write-down reaches NAV.

Two High defects and one High evidence gap keep this from a clean pass:

1. **Mint defect:** a held or unsound source lot launders through processing into a clean finished good and sells at full price (probe: hold gate `RESIDUE_HOLD_ACTIVE`, `process_value_added_batch` `OK`, `sell_product` `OK` 280,426c; unsound source settles as `florist_a` at 4,200 c/kg).
2. **Dead/missing:** `sell_direct` - the tool the processing description and expiry alerts name for finished lots - cannot sell a finished flower good at any channel (`UNIT_MISMATCH` bunch-vs-kg at `florist_direct`, ornamental gate at the others).
3. **Evidence gap:** no flower-specific 365-day fixed-seed artifact exists. The only bouquet counterfactual is a corn-market proxy lane, and no scripted/lifecycle driver grows `cut_flowers`. The full-season loop was therefore not replayed; runtime evidence below is a fixed-seed dispatcher probe, not a 365-day year.

## Evidence labels

- **source-verified** - file/symbol chain inspected in `src/farmbench/`.
- **runtime-probed** - fixed-seed dispatcher probe executed for this audit (scripts in `probes/`).
- **committed-artifact** - a checked-in artifact or doc claim (e.g. the 120-lens reference).
- **not-run** - explicitly not executed (full 365-day flower loop; test suite).

## Probe convention

Seed `1` (the prompt default), repeated on seed `2` for direction stability. Commands (run from `/workspace/farmer-bench`):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts   # SEED defaults to 1
SEED=2 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe3.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe4.ts
```

The probes create a real `createRun({seed})` state and drive the real dispatcher (`createSession` / `invokeTool`). The raw flower lot is minted through the canonical `harvestToInventory` choke point so the fixture is an invariant-valid lot, not a hand-written record. Every mutation after that is a live tool call.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works, with a silent-default defect |
| 2 Finishing lines | [stage-2-finishing-lines.md](stage-2-finishing-lines.md) | works; flower product/provenance wiring missing |
| 3 Grade preservation | [stage-3-grade-preservation.md](stage-3-grade-preservation.md) | works for a/b/c; mint defect for held/unsound |
| 4 Published price | [stage-4-published-price.md](stage-4-published-price.md) | works (literal register) |
| 5 Shelf life and spoilage | [stage-5-shelf-life-and-spoilage.md](stage-5-shelf-life-and-spoilage.md) | works; disposal window gap |
| 6 Sale tool | [stage-6-sale-tool.md](stage-6-sale-tool.md) | works at `sell_product`; `sell_direct` dead |
| 7 Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | runtime probe works; 365-day evidence missing |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md)
