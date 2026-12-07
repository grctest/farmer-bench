# Findings and fixes — sugar beet

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior `prompt_results/consequences/crops/sugar-beet/` report existed in this workspace (only `agent-sales-readiness-v2` and `entity-readiness` under `prompt_results/`), so there are no prior sugar-beet findings to resolve or carry forward.

## Open findings

### SB-01 — Unharvested sugar beet has no carryover marker (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/field-history.ts:694` (`UNHARVESTED_HISTORY_MARKERS`), consumed by `hasUnharvestedHistoryMarker` (`:711`) and `unharvestedCarryoverFitnessFactor` (`:750`).
- **Why it matters:** The prompt's N2 requires that an unharvested stand stay consequential next year. pumpkin and dry bean carry `unharvested_*` markers; sugar beet does not, so a skipped harvest yields no bounded fitness haircut (only rotation pressure from the planting row). This is an asymmetry that can let a neglected stand escape part of its consequence.
- **Exact fix:** add `sugar_beet: 'unharvested_sugar_beet'` to `UNHARVESTED_HISTORY_MARKERS`, or justify in code why root crops are excluded and document it in `lat.md/crops.md`.
- **Positive regression:** plant sugar beet year 0, never harvest; year 1 plant sugar beet on the same field → assert `unharvestedCarryoverFitnessFactor < 1` (bounded ≥0.82) and no other multiplier changes.
- **Negative regression:** plant and harvest sugar beet year 0; year 1 plant → factor exactly 1 and legacy fields bit-identical.

### SB-02 — `protect_clamp` rejection names the wrong enabling tool (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/storage.ts:177` returns `enablingTool: 'configure_root_store'`, but `protect_clamp` is dispatched by `manage_storage` (`storage.ts:1814`, `:1856`).
- **Why it matters:** the agent is pointed at a tool that cannot perform the action, causing friction after the clamp is already protected.
- **Exact fix:** change the `enablingTool` to `manage_storage` (or drop it, since the lot is already protected), or document `configure_root_store` as alias dispatch.
- **Positive regression:** call `manage_storage{action:'protect_clamp'}` twice → second returns `PRECONDITION_FAILED` with `enablingTool: 'manage_storage'`.
- **Negative regression:** first call returns `OK`, one 1,200¢ debit, no second debit.

### SB-03 — Value-factor-above-1 cash cap not proven to be single authority (Low)
- **Evidence class:** source-verified partially / open.
- **Location:** `src/farmbench/engine/crop-quality.ts:297` (`sugarBeetValueFactorForMeasuredQuality`, max 1.2) and `:1577` (`valueCents` scaling) vs `src/farmbench/engine/market-sale-paths.ts:638`.
- **Why it matters:** the prompt asks explicitly whether a factor above 1 can lift cash and whether it is capped consistently. `settledLotPriceCents` can prefer `explicitPerUnit`/book value over the factor, so the factor's upward effect may not reach cash uniformly.
- **Exact fix:** ensure the sugar-beet value factor is applied once in the lot value at harvest/regrade and never re-applied at sale; add a cap test.
- **Positive regression:** high-sugar/low-tare lot → assert cash equals the capped book value, not factor × base twice.
- **Negative regression:** low-sugar/high-tare lot → cash strictly lower at every outlet.

## Non-findings
- Lifter scoping, frost exposure, holding-window alerting and paid protection are implemented and source-verified; no defect found there.
