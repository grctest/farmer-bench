# Findings and fixes — Barley (`barley`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-BAR-04 — Straw byproduct recognises `other_income` in the bale path (High)

**Evidence (source-verified).** The harvest path creates a `straw-bedding` lot without an income credit (`crop-completion-harvest.ts:310-320`). The `bale_straw` operation still posts `inventory` debit / `other_income` credit at `crop-operations.ts:1787-1803`.

**Exact fix.** Defer `other_income` to a straw sale in `crop-operations.ts:1787-1803`; keep inventory-only at creation and add a double-count guard in `settledLotPriceCents`.

**Positive regression scenario.** Harvesting/baling straw leaves zero `other_income` until a straw sale settles.

**Negative regression scenario.** A replayed harvest or bale produces no second income credit.

### F-BAR-01 — Prompt cites crop-quality.ts for barley protein; live owner is crop-nutrients.ts (Low)

**Evidence (source-verified).** `barleyProteinPctFromNitrogen` is owned by `crop-nutrients.ts:132` with callers in `crop-completion-harvest.ts:700` and `crop-operations.ts`; `crop-quality.ts` owns the 9-12.5% `MALTING_PROTEIN_BAND_PCT` acceptance band.

**Exact fix.** Update the citation; no code fix needed.

**Positive regression scenario.** A metered N plan lands protein in 9-12.5% and grades malting.

**Negative regression scenario.** A heavy early N dose pushes protein above 12.5% and grades feed.

### F-BAR-03 — Malting protein-band plan discrepancy cannot be reconciled from plans (Low)

**Evidence (source-verified).** The prompt records a plan text stating 11.5-13.5% while the source contract is 9-12.5%; `plans/` is excluded by the prompt's evidence rule.

**Exact fix.** Reconcile the plan text to the 9-12.5% source band outside this audit; no source change.

**Positive regression scenario.** 12.5% protein grades malting.

**Negative regression scenario.** 13.0% protein grades feed.

## Resolved since the prior audit

- **F-BAR-02 — Calibrated spring-grain soil gate was 3 C** — closed by `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain:347-353`. Now `minSoilTempC: 4`, matching the published 4 C floor.
- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
