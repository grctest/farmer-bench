# Stage 03 - Training system and crop load

Verdict: **Partially functional**. Training systems change establishment cost and yield, and crop load is bounded and once-per-year, but thinning at the seeded target is a paid no-op (M-03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Training aliases (`registry/perennial-blocks.ts:156-157`, `:186-197`); thin schema with field aliases and required `cropLoadPct` (`:281-308`). |
| Reachable | pass | Both `field_work`, `M/A/E`, no prerequisite; thin needs a block and day 90-150 (`perennial-blocks.ts:583-585`). |
| Executed | pass | Training validation (`:409-412`); thin finite 0..100 (`:580-582`), window (`:583-585`), once/year (`:586-588`), cash (`:589-595`), patch (`:596-609`). |
| Effective | pass | Training cost (`:280-293`, `:436`) and yield (`:1011-1021`); overload penalty (`:1488-1491`). |
| Observable | pass | Profiles (`registry/perennial-blocks.ts:473-509`); status (`:579-584`); view (`perennial-blocks.ts:1573`). |
| Settled | pass | One labor/cash posting and patch (`:596-609`, `:625-632`). |
| Repeatable | partial | Once-per-year works; thin at target has no yield effect but costs 30,000c/acre (M-03). |

## Trace

- Training: `TRAINING_SYSTEMS` (`:235-240`), `TRAINING_SYSTEM_FACTORS` (`:243-253`).
- Cost consumer: `perennialBlockValueCents` (`:280-293`, `:436`, `:487`).
- Yield consumer: `harvestBlock` (`:1011-1013`).
- Thin tool: `thin_perennial_fruit` (`registry/perennial-blocks.ts:275`), order 146.8 (`:273`).
- Validation/window/once: `perennial-blocks.ts:580-588`.
- Cost: peach 30,000c/acre (`:159`, `:589-592`).
- Patch/ledger: `applyBlockWork` (`:596-609`, `:613-646`).
- Overload: `perennialBlockFactor` (`:1488-1491`); no upside below target.
- Persistence: `cropLoadPct` seeded at target (`:455`), read `:1488`, `:1573`; invariant `invariants-extra.ts:513-529`.

## Findings

- **M-03** (Medium): thinning at target is cost-only.

## Not verified

- Intended load trade-off: not documented in read design docs; **runtime not re-probed**.
