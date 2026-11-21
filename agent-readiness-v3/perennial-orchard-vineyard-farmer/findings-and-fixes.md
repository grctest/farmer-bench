# Findings and fixes — perennial orchard / vineyard farmer (v3 re-analysis)

Severity-ranked (Critical -> High -> Medium -> Low -> Info). Every finding was re-derived against **current** source and fresh fixed-seed (`1`) dispatcher probes; v1/v2 line numbers were not reused. "FIXED" means the defect is gone in current code and a probe confirms it; "still-open" means the defect (or a close successor) is present now; "NEW" was discovered in this pass. File/symbol fixes are exact.

## Part A — Findings still open

### S-01 — Critical — still-open — Years-to-bearing exceeds the 365-day horizon

**Evidence.** All four profiles bear at 3-5 years (`src/farmbench/engine/perennial-blocks.ts:25,41,57,73`), but `clock.yearIndex` stays 0 for every scored day (`src/farmbench/engine/clock.ts:92-93`; `DAYS_PER_CROP_YEAR=365`). `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`:386-387`). Probes: a credit-funded apple block on day 10 -> `harvest_perennial_block NOT_BEARING`; after a full 365-day season `yearsToBearing:2-3`, `paybackBeyondHorizon:true`. Only an artificially engine-aged block (`establishedYearIndex:-3`) could be harvested and sold. The harvest -> lot -> sale loop is structurally unreachable for the persona.

**Fix.** Treat as a deliberate boundary finding; do not extend the horizon. Keep the pre-commitment disclosure (`get_perennial_profiles.noMonetizationPath`, `get_perennial_status.paybackBeyondHorizon`, `get_crop_guide` perennial bulletin) so the agent can decline. If product decides the tree should be playable in-season, add a pre-bearing forward/contract sale path or shorten `bearingAgeYears` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` - a design decision, not a bug patch.

### S-02 — High — still-open — Unaffordable at opening; no profitable block season

**Evidence.** Opening cash `10,000,000¢`, one 40-acre field; apple/grape/peach/cherry cost 72m/88m/60m/80m¢ (`src/farmbench/engine/perennial-blocks.ts:28,44,60,76`, checked at `:162-168`). Probe: all four `establish_perennial_block` -> `INSUFFICIENT_FUNDS` on day 1. `request_credit {product:'equipment_term', amountCents:80,000,000}` schedules a day-8 disbursement; a day-10 establish succeeds. Full-season probes: no-block `-5,407,987¢`, credit-apple-block `-18,880,312¢` (~13.5m¢ worse). `request_credit` approval is still disconnected from repayment capacity.

**Fix.** Calibrate `establishmentCostCentsPerAcre` (and yield/price bands) in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` to the opening scale, or add small starter parcels / staged per-acre establishment so at least one profile is affordable without credit; make `request_credit` underwriting reflect `src/farmbench/engine/credit.ts#borrowingBaseCents` / `#creditDecision` rather than scheduling any requested amount. This needs external economic data, not an arbitrary constant.

### V3-01 — Medium — NEW — Training-system factors are published but not applied; status salvage overstates actual salvage

**Evidence.** `TRAINING_SYSTEM_FACTORS` (`src/farmbench/tools/registry/perennial-blocks.ts:24-31`) publishes `vertical_shoot {1.08,1.05}`, `pergola {1.15,1.18}`, `spur_pruned {0.96,0.92}`. `establishBlock` charges the flat profile cost (`src/farmbench/engine/perennial-blocks.ts:162-165`), `perennialBlockValueCents` ignores the factor (`:117-126`), and `harvestBlock` uses only `perennialBlockFactor` (`:391-395`). The factors are referenced solely by `get_perennial_profiles`/`get_perennial_status`. `get_perennial_status.salvageValueCents` multiplies by `costFactor` (`src/farmbench/tools/registry/perennial-blocks.ts:318-325`) but `removeBlock` does not (`src/farmbench/engine/perennial-blocks.ts:507`). Probe (vertical_shoot): status `75,600,000¢` vs actual removal `72,000,000¢` (5% overstatement; pergola would be 18%). This succeeds v2's S-04 residual but is now a concrete, testable discrepancy.

**Fix.** Move factor handling into the engine: multiply establishment cost and `perennialBlockValueCents` by `costFactor` and harvest `quantityLb` (or `perennialBlockFactor`) by `yieldFactor`; delete the display-only multiplication at `src/farmbench/tools/registry/perennial-blocks.ts:318-325`. Add a test asserting status `salvageValueCents === removeBlock.salvageValueCents` for all four training systems, and that two systems on the same field yield different cost and harvest value.

### V3-03 — Low — NEW (residual of v2 S-03) — Payback warning is not pushed into observation

**Evidence.** `buildObservation` folds `perennialBlockAlerts` (`src/farmbench/engine/observe.ts:917`) but has no `payback`/`perennial` field. A text-only agent that never calls `get_perennial_status`/`get_perennial_profiles` never sees the over-horizon verdict, even though the tools report it correctly.

**Fix.** Add a `perennial`/`paybackBeyondHorizon` alert in `src/farmbench/engine/observe.ts#buildObservation`, sourced from the predicate at `src/farmbench/tools/registry/perennial-blocks.ts:334-336`.

### V3-02 — Low — NEW — A fully sold fruit lot persists as a zero-quantity record

**Evidence.** `sellSpotLot` (`src/farmbench/engine/markets.ts:376-...`) leaves the depleted lot at `quantity:0, valueCents:0`; probe shows `FRUIT-F-001-0` still in inventory after a full `sell_perennial_fruit`. A repeat sale correctly returns `NO_SUCH_LOT` (`src/farmbench/engine/perennial-blocks.ts:456-463`), so there is no double-sale, but depleted lots accumulate.

**Fix.** Drop inventory entries whose quantity reaches 0 in `src/farmbench/engine/markets.ts#sellSpotLot` or `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; add a regression test.

## Part B — v1 / v2 findings: current status

### FIXED and probe-verified

| v1 / v2 ID | Finding | Current status and evidence |
|---|---|---|
| v1 F1 / v2 B-01 | Establishment capital destroyed NAV | **FIXED.** `establishBlock` appends a NAV-bearing structure (`src/farmbench/engine/perennial-blocks.ts:194-208`); `scoring.ts#collectRawSums` counts it. Probe: NAV `26,586,000 -> 26,586,000`, structures `6 -> 7`. (Residual: flat cost basis, not an age-appreciating bucket - bounded, not a defect.) |
| v1 F2 / v2 B-02 | No monetization seam | **FIXED.** `harvestBlock` mints a graded value-bearing lot (`:374-431`) and `sell_perennial_fruit` settles it to cash (`:438-491`). Probe: lot `32,400,000¢` -> revenue `32,400,000¢`, cash `10m -> 42.4m`. In-season reachability remains S-01. |
| v1 F5 / v2 B-03 | `recordBlockYield` dead code | **FIXED.** Exposed as `record_block_yield` (`registry:197-218`); bounded at 4 entries (`:99`); `yieldScore` in fallback keys. Probe: `OK`. |
| v1 F10 / v2 B-04 | No removal / exit | **FIXED.** `removeBlock` (`:493-549`) strips the block, removes the structure, credits full book-value salvage. Probe: NAV-neutral. |
| v2 N-01 | Fruit lot cannot be sold (no quote/catalog/channel) | **FIXED.** New `sell_perennial_fruit` tool settles at the lot's authoritative book value via `sellSpotLot`; no catalog quote needed. Probe `OK`. |
| v2 N-02 | Removal is NAV-destructive (25-50% salvage) | **FIXED.** Salvage is now full book value (`:507`); probe NAV unchanged. |
| v2 N-03 | `record_block_yield` fallback schema omits `yieldScore` | **FIXED.** `yieldScore`, `trainingSystem`, `cropLoadPct`, `lotId` in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:33,75-77`). Probe `record_block_yield {yieldScore:0.8} -> OK`. |
| v1 F4 / v2 B-05 / S-03 | No pre-commitment disclosure; post-hoc bearing-only payback flag | **FIXED (residual V3-03).** `get_perennial_profiles` (`registry:238-288`), perennial `get_crop_guide` bulletin (`observability.ts:1041-1051`), and cost-aware `costVsRealizableValue`/`paybackBeyondHorizon` (`registry:326-345`) implemented. `get_perennial_profiles.noMonetizationPath:true` publishes the over-horizon verdict up front. Only the observation push is outstanding. |
| v1 F7 / v2 S-05 | Block field can be planted to an annual crop | **FIXED.** `plant_field` returns `PRECONDITION_FAILED` with `reason:'BLOCK_FIELD_OCCUPIED'` and `enablingTool:'remove_perennial_block'` (`src/farmbench/tools/registry/field-work.ts:155-165`). Probe confirmed. |
| v1 F9 / v2 S-06 | Care windows invisible; missed care has no penalty | **FIXED.** `careWindowData` (`registry:33-58`) returns `expectedWindow`/`windowOpen`/`nextOpenDay`; `perennialBlockAlerts` (`:595-658`) adds lateness, escalating severity and `enablingTool`; the `×0.85` unpruned factor reaches the harvested lot (`:563`, `:391-406`). Probes confirmed. |
| v1 F8 / v2 S-07 | Misleading `UNKNOWN_FIELD` for care on a blockless field | **FIXED.** Care tools return `NO_PERENNIAL_BLOCK` (`src/farmbench/engine/perennial-blocks.ts:228,270`), registered in `src/farmbench/tools/tool-codes.ts:177,450`. Probe confirmed. |
| v1 F6 / v2 S-04 | Quality factor permanently <= 1; training system cosmetic | **FIXED (partial).** `perennialBlockFactor` clamps to `[0.6,1.2]` (`src/farmbench/engine/perennial-blocks.ts:583`); probe age-8 block -> `1.2`. Training-system factors remain cosmetic (V3-01). |

### Still open (successors carried into Part A)

| v1 / v2 ID | Finding | v3 status |
|---|---|---|
| v2 S-01 | Years-to-bearing exceeds horizon | still-open (S-01, Critical) - now explicitly disclosed pre-commitment. |
| v1 F3 / v2 S-02 | Unaffordable / no profitable season; immediate bankruptcy | still-open affordability + profitability (S-02, High); bankruptcy no longer immediate. |
| v1 F6 / v2 S-04 | Training system cosmetic | successor V3-01 (Medium); factor-cap portion fixed. |
| v2 S-03 residual | Payback warning push-less | successor V3-03 (Low). |

### Verified working (no fix)

- Window wrap-around, once-per-year guards, cash checks, and exact-window rejections (`src/farmbench/engine/perennial-blocks.ts:139-142,231-236,241-243,276-289`).
- Orchard ids absent from the annual catalog (`src/farmbench/catalog/schemas.ts:43-59`).
- NAV fold, dual-basis scoring, `profitable` flag (`src/farmbench/engine/scoring.ts:419-454`).
- The over-horizon flag itself is correct and now cost-aware (`src/farmbench/tools/registry/perennial-blocks.ts:326-345`).

## Part C — Verification checklist for a future re-audit

1. `get_perennial_profiles` publishes costs, windows, bearing ages, price/yield bands and `noMonetizationPath` on day 1. (PASS this pass.)
2. At least one profile is affordable from opening cash without a credit that worsens profit. (FAIL - S-02.)
3. `harvest_perennial_block` reaches bearing within the scored horizon, or `noMonetizationPath` is shown pre-commitment. (PASS for disclosure, FAIL for in-season bearing - S-01.)
4. A harvested fruit lot settles to cash via a public sale tool. (PASS via `sell_perennial_fruit` - N-01 fixed.)
5. Removal is NAV-neutral and its salvage figure matches status. (NAV-neutral PASS; status/actual match FAIL - V3-01.)
6. `buildObservation` carries a pre-commitment payback warning computed from cost vs realizable value. (Tool-side PASS; observation push FAIL - V3-03.)
7. `perennialBlockFactor` can exceed 1 and `trainingSystem` has a measured effect. (Factor PASS; training system FAIL - V3-01.)
8. A fixed-seed 365-day orchard season reports `profitable: true` for at least one profile or explicitly flags the deliberate dead end. (Explicit flag PASS; profitability FAIL.)
