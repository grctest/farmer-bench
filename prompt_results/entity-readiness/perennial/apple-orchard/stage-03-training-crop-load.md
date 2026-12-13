# Stage 03 - Training system and crop load

Verdict: **Partially functional**. Training systems genuinely change both establishment cost and harvest yield, and crop load is bounded and once-per-year. The crop-load mechanic is penalty-only: thinning at the seeded target is a paid no-op (M-03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `trainingSystem`/`training_system` are admitted by the establishment schema (`registry/perennial-blocks.ts:156-157`, `:186-197`); `thin_perennial_fruit` declares `fieldId`/`field_id`, `cropLoadPct` and required `cropLoadPct` (`:281-308`). |
| Reachable | pass | Both tools are `field_work`, phase `M/A/E`, no prerequisite; thinning additionally needs a block on the field and the day inside `thinStartDay..thinEndDay` (`perennial-blocks.ts:583-585`). |
| Executed | pass | `establishBlock` validates `isTrainingSystem` (`perennial-blocks.ts:409-412`); `thinFruit` validates a finite 0..100 load (`:580-582`), the window (`:583-585`), once per crop year (`:586-588`), cash (`:589-595`) and applies the patch through `applyBlockWork` (`:596-609`, `:613-646`). |
| Effective | pass | Training `costFactor` multiplies establishment cost/NAV (`:280-293`, `:436`); training `yieldFactor` multiplies harvest quantity (`:1011-1021`). Overload penalty is applied in `perennialBlockFactor` (`:1488-1491`). |
| Observable | pass | `get_perennial_profiles` publishes every training factor and the care windows (`registry/perennial-blocks.ts:473-509`); `get_perennial_status` publishes `cropLoadPct`, `lastThinYearIndex` and the training factors (`:579-584`); block view publishes load (`perennial-blocks.ts:1573`). |
| Settled | pass | Thinning posts `labor` debit / `cash` credit once and persists `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` (`perennial-blocks.ts:596-609`); no other posting. |
| Repeatable | partial | The once-per-year guard works, but a thin at the target load changes nothing in the yield factor while still charging 32,000c/acre (M-03). |

## Trace

- Training catalog: `TRAINING_SYSTEMS` (`perennial-blocks.ts:235-240`); `TRAINING_SYSTEM_FACTORS` (`:243-253`) = open_center 1/1, vertical_shoot 1.08/1.05, pergola 1.15/1.18, spur_pruned 0.96/0.92 (yield/cost).
- Cost consumer: `perennialBlockValueCents` (`:280-293`) used for cash check and structure resale (`:436`, `:487`).
- Yield consumer: `harvestBlock` (`:1011-1013`).
- Thin tool: `thin_perennial_fruit` (`registry/perennial-blocks.ts:275`), order 146.8 (`:273`).
- Validation: finite and 0..100 (`perennial-blocks.ts:580-582`); window (`:583-585`); once per year (`:586-588`); cost `max(1, round(acres * thinCostCentsPerAcre))` (`:589-592`).
- Ledger/patch: `applyBlockWork` (`:613-646`) posts labor/cash and writes the block patch.
- Overload term: `perennialBlockFactor` (`:1488-1491`): `load > target` multiplies by `1 - min(0.25, (load - target) * 0.005)`; a lower load has no positive term.
- Persistence: `cropLoadPct` is seeded at target on establishment (`:455`), can only be written by `thinFruit`, and is read by the factor (`:1488`) and view (`:1573`).
- Invariant: load bounded 0..100 (`invariants-extra.ts:513-529`).
- No bypass: the tool caps at 100, so the maximum penalty (0.175 at load 100) cannot be avoided by passing an out-of-range value; the handler rejects non-finite and out-of-range numbers.

## Findings

- **M-03** (Medium): Thinning at the target load is cost-only. See `findings-and-fixes.md#M-03`.

## Not verified

- Whether a higher load was ever intended to raise quantity: **not documented in the read design docs**; the source has no such term. Runtime behaviour not re-probed.
