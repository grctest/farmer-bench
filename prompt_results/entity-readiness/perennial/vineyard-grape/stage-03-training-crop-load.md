# Stage 03 - Training system and crop load

Verdict: **Partially functional**. Training systems change both establishment cost and yield, and crop load is bounded and once-per-year, but thinning at the seeded target is a paid no-op (M-03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Training aliases in the establishment schema (`registry/perennial-blocks.ts:156-157`, `:186-197`); `thin_perennial_fruit` declares field aliases and required `cropLoadPct` (`:281-308`). |
| Reachable | pass | Both `field_work`, phase `M/A/E`, no prerequisite; thin requires a block and a day in 110-170 (`perennial-blocks.ts:583-585`). |
| Executed | pass | `establishBlock` validates the training system (`:409-412`); `thinFruit` validates finite 0..100 (`:580-582`), window (`:583-585`), once per year (`:586-588`), cash (`:589-595`), then applies the patch (`:596-609`). |
| Effective | pass | Training cost factor reaches establishment/NAV (`:280-293`, `:436`); yield factor reaches harvest quantity (`:1011-1021`); overload penalty (`:1488-1491`). |
| Observable | pass | Profiles publish training factors and windows (`registry/perennial-blocks.ts:473-509`); status publishes load/last thin (`:579-584`); block view publishes load (`perennial-blocks.ts:1573`). |
| Settled | pass | One `labor`/`cash` posting and one block patch (`:596-609`, `:625-632`). |
| Repeatable | partial | Once-per-year guard works; thin at target has no yield effect but costs 26,000c/acre (M-03). |

## Trace

- Training: `TRAINING_SYSTEMS` (`perennial-blocks.ts:235-240`); `TRAINING_SYSTEM_FACTORS` (`:243-253`).
- Cost consumer: `perennialBlockValueCents` (`:280-293`, `:436`, `:487`).
- Yield consumer: `harvestBlock` (`:1011-1013`).
- Thin tool: `thin_perennial_fruit` (`registry/perennial-blocks.ts:275`), order 146.8 (`:273`).
- Validation/window/once: `perennial-blocks.ts:580-588`.
- Cost: `max(1, round(acres * thinCostCentsPerAcre))` with grape 26,000c/acre (`:143`, `:589-592`).
- Patch/ledger: `applyBlockWork` (`:596-609`, `:613-646`).
- Overload term: `perennialBlockFactor` (`:1488-1491`); load below target has no positive term.
- Persistence/invariant: `cropLoadPct` seeded at target (`:455`), read at `:1488`, `:1573`; bounded 0..100 (`invariants-extra.ts:513-529`).

## Findings

- **M-03** (Medium): thinning at target is cost-only. See `findings-and-fixes.md#M-03`.

## Not verified

- Intended load trade-off: not documented in the read design docs; runtime not re-probed.
