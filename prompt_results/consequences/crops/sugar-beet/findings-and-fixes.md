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
- **Re-verified:** `field-history.ts:694-698` (markers are pumpkin/dry_bean only), `:711-722` (`hasUnharvestedHistoryMarker`), `:750-782` (`unharvestedCarryoverFitnessFactor`, live via `crop-completion.ts:821-825`) (source-verified).
- **Correction (scope):** the parenthetical "only rotation pressure from the planting row" is wrong: no planting row is ever written (`withPlantingHistoryQuality`, `field-history.ts:669`, has zero callers, and every `withFieldHistory` caller passes a harvest yield). The skipped season therefore contributes **no** history row at all - no unharvested marker, no rotation-pressure row, no consecutive-crop signal - and even the pumpkin/dry-bean marker path cannot fire. What does survive is the separate plow obligation (`PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet`, `field-history.ts:788-792`), which applies to a **harvested** root crop, not to the unharvested stand. Severity stays Medium.

### SB-02 — `protect_clamp` rejection names the wrong enabling tool (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/storage.ts:177` returns `enablingTool: 'configure_root_store'`, but `protect_clamp` is dispatched by `manage_storage` (`storage.ts:1814`, `:1856`).
- **Why it matters:** the agent is pointed at a tool that cannot perform the action, causing friction after the clamp is already protected.
- **Exact fix:** change the `enablingTool` to `manage_storage` (or drop it, since the lot is already protected), or document `configure_root_store` as alias dispatch.
- **Positive regression:** call `manage_storage{action:'protect_clamp'}` twice → second returns `PRECONDITION_FAILED` with `enablingTool: 'manage_storage'`.
- **Negative regression:** first call returns `OK`, one 1,200¢ debit, no second debit.
- **Re-verified:** `tools/registry/storage.ts:173-179` still returns `enablingTool: 'configure_root_store'`, while `protect_clamp` is dispatched from `manage_storage` (`storage.ts:1810-1818` tool, `:1856-1858` action) and the cost is `PROTECT_CLAMP_COST_CENTS = 1_200` (`:150`) (source-verified).

### SB-03 — Value-factor-above-1 cash cap not proven to be single authority (Low)
- **Evidence class:** source-verified partially / open.
- **Location:** `src/farmbench/engine/crop-quality.ts:297` (`sugarBeetValueFactorForMeasuredQuality`, max 1.2) and `:1577` (`valueCents` scaling) vs `src/farmbench/engine/market-sale-paths.ts:638`.
- **Why it matters:** the prompt asks explicitly whether a factor above 1 can lift cash and whether it is capped consistently. `settledLotPriceCents` can prefer `explicitPerUnit`/book value over the factor, so the factor's upward effect may not reach cash uniformly.
- **Exact fix:** ensure the sugar-beet value factor is applied once in the lot value at harvest/regrade and never re-applied at sale; add a cap test.
- **Positive regression:** high-sugar/low-tare lot → assert cash equals the capped book value, not factor × base twice.
- **Negative regression:** low-sugar/high-tare lot → cash strictly lower at every outlet.
- **Correction (now resolved by source trace):** the factor is applied once to the lot's `valueCentsPerUnit` at harvest (`crop-completion-harvest.ts:1254-1266`, `:1356-1360`) and once as a bounded regrade ratio at Night (`crop-quality.ts:1558-1577`, `qualityKeep` clamped 0.6-1). At sale, `settledLotPriceCents` pays `min(bookValuePerUnit, gradeAdjustedMarketPriceCents)` (`market-sale-paths.ts:687-690`), so a factor above 1 **cannot lift cash above the grade-adjusted market quote**. The only branch that can exceed the quote requires `stateDerivedValueFactor === true` **and** a persisted `lot.settledValueFactor` (`:682-686`), and no writer ever persists that lot field (only readers: `markets.ts:802-803`, `markets-tool-sell-spot.ts:620-627`, `markets-specialty.ts:1285-1292`) - see NEW-02. Severity stays Low.
- **Improved fix:** keep `settledLotPriceCents` as the single cap authority; either delete the dormant `stateDerivedValueFactor` branch or make it multiply `gradeAdjustedMarketPriceCents` (never raw `basePrice`) and add a regression that a sample-grade sugar-beet lot with a >1 value factor pays no more than the sample quote.

## Non-findings
- Lifter scoping, frost exposure, holding-window alerting and paid protection are implemented and source-verified; no defect found there.

---

## New findings (enhancement pass)

### NEW-01 (Critical) — Default zoned harvest bypasses sugar-beet lift settlement

- **Evidence class:** source-verified.
- **Symbols / locations:** `registry-work-order-harvest.ts:260-265` (zoned fan-out before the whole-field gates), `scheduler/index.ts:1055-1091`, `crop-zone-commit.ts:488-500` (only ids/day/year/reference price reach `harvestZone`), `crop-zones.ts:1071-1092` (defaults for efficiency, delay, combine loss, moisture; synthetic test weight), `crop-completion-harvest.ts:1146-1154` (whole-field lifter scoping and 6% generic-lift tare), `scenario.ts:724-745` + `run-config.ts:89-93` (zones are the default).
- **Why it matters:** on the default zoned path the beet lifter is not scoped, no 6% generic-lift tare/breakage is charged, no sucrose/tare measurement drives grade or value factor, no frost quality risk is stamped and no clamp storability record is created - the lot is minted from reference price with a synthetic 54-60 lb/bu test weight even though sugar beet is a tonne lot. The gate-1/gate-8 chains (and N3/N4 in the matrix) describe the whole-field path only, which is unreachable while the opening field has zones.
- **Fix:** make the zoned harvest call the same settlement helper as the whole-field path (lifter scope, sugar/tare overlay, frost gate, storability stamp, no synthetic test weight for root lots), with one shared owner.
- **Positive regression:** zoned vs whole-field harvest of the same beet stand with a generic lifter → identical tare, grade, value factor and storability.
- **Negative regression:** a flower zoned harvest keeps its flower-only overlay; a clean scoped lift is not double-docked.
- **Canonical issue:** shared with `SBA-01` (soybean), `WW-C02` (winter-wheat), `CAN-01` (canola), `SUF-01` (sunflower); fix once in the shared helper.

### NEW-02 (Low) — `settledValueFactor` is read by three sale paths but never written

- **Evidence class:** source-verified.
- **Symbols / locations:** `market-sale-paths.ts:413`, `:646-647`, `:682-690`; readers `markets.ts:802-803`, `markets-tool-sell-spot.ts:620-627`, `markets-specialty.ts:1285-1292`; no writer in `src/farmbench` (harvest persists `valueCentsPerUnit` at `crop-completion-harvest.ts:1356-1360`, not `settledValueFactor`).
- **Why it matters:** the branch advertised as letting a state-derived factor above 1 raise payable cash is dead, and if a future writer populates it, `payable = round(basePrice * stateFactor)` skips `gradeAdjustedMarketPriceCents` - a sample-grade lot could be paid above its grade quote.
- **Fix:** either remove the branch or apply the factor to `gradeAdjustedMarketPriceCents`; add an anti-mint test.
- **Positive regression:** a lot with a persisted `settledValueFactor = 1.2` and sample grade pays no more than the sample quote.
- **Negative regression:** a normal lot's payable is unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SB-01 | Corrected (scope: no history row at all; plow obligation is separate) |
| SB-02 | Confirmed |
| SB-03 | Corrected (traced: capped at grade-adjusted quote; above-1 branch dormant) |
| NEW-01 | New (Critical): zoned harvest bypasses sugar-beet lift settlement |
| NEW-02 | New (Low): dormant `settledValueFactor` branch with a latent grade bypass |

Counts: 1 confirmed / 2 corrected / 0 invalidated / 2 new. No runtime probe: seed 1, standard ruleset, "standard diversified farm", 365-day horizon, not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.
- `FIX-FIELDHIST` - Same-year double crop accepted; ordering still enforced. Source: `engine/field-history.ts; engine/state/invariants-extra.ts`. Test: `tests/unit/engine/enh-field-history-invariant.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
