# Findings and fixes — perennial orchard / vineyard farmer (v2 re-analysis)

Severity-ranked (Critical → High → Medium → Low → Info). Every finding was re-derived against **current** source and fixed-seed (`1`) dispatcher probes; v1 line numbers were not reused. "FIXED" means the v1 defect is gone in current code and a probe confirms it; "still-open" means the defect (or a close successor) is present now. File/symbol fixes are exact.

## Part A — v1 findings now FIXED (verified against current code)

### B-01 — FIXED — Establishment capital is recognized in NAV (v1 F1, Critical)

**v1 symptom:** Establishing a block dropped NAV by the full 72,000,000¢ with no offsetting asset (`NavBreakdown.perennialStands` stayed 0).

**Current status:** FIXED. `establishBlock` now builds a `blockAsset` structure with `resaleValueCents = acres × establishmentCostCentsPerAcre` and appends it to `state.structures` (`src/farmbench/engine/perennial-blocks.ts:110-125`, `:193-207`). `src/farmbench/engine/scoring.ts#collectRawSums` sums `state.structures[].resaleValueCents` into the `structures` bucket (`:115-118`), with a 0.5 forced-liquidation haircut (`:249-252`). **Probe:** NAV before = after = 26,934,344¢ (delta 0); `structures` 6,500,000¢ → 78,500,000¢ (+72,000,000¢). The credit-funded run now survives to day 365 instead of bankrupting by day 12.

**Residual:** value is a flat cost basis, not age-appreciating; no dedicated `perennialBlocks` bucket (tracked in S-04/stage 2).

### B-02 — FIXED (partial) — A fruit lot is minted by harvest (v1 F2, Critical)

**v1 symptom:** No tool turned a block into inventory; `harvest_field → NO_CROP`; no apple/grape/peach/cherry lot existed.

**Current status:** FIXED at the lot-minting step. `harvestBlock` (`src/farmbench/engine/perennial-blocks.ts:375-432`) is registered as `harvest_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:97-119`) and mints a graded, value-bearing lot: `productId:'apple'`, `quantityLb`, `grade`, `valueCents`, `saleRedirect:['sell_spot']`. It grades from `perennialBlockFactor` and calls `recordBlockYield` automatically (`:392-416`, `:408`). **Probe (engine-aged block):** `OK`, lot `FRUIT-F-001-0`, `quantity:612,000 lb`, `valueCents:23,409,000`, `grade:'US No. 2'`, `qualityFactor:0.765`.

**Residual (critical):** the lot cannot be sold (N-01) and is unreachable in-season (S-01) — so v1 F2 is only partially closed.

### B-03 — FIXED — `recordBlockYield` is exposed (v1 F5, Critical)

**v1 symptom:** `recordBlockYield` was dead code; `invokeTool('recordBlockYield', …) → UNKNOWN_TOOL`; `yieldHistory` never populated.

**Current status:** FIXED. Registered as `record_block_yield` (order 150.6, `src/farmbench/tools/registry/perennial-blocks.ts:120-141`); engine implementation bounds/caps history at `MAX_BLOCK_YIELD_HISTORY = 4` (`src/farmbench/engine/perennial-blocks.ts:97-98`, `:343-372`). **Probe:** `record_block_yield {fieldId:'F-001',yieldScore:0.8} → OK`. **Residual:** native schema omits `yieldScore` (N-03).

### B-04 — FIXED — Block removal / salvage exists (v1 F10, High)

**v1 symptom:** No remove/sell/write-off function; capital permanently stranded.

**Current status:** FIXED. `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:435-496`) + tool `remove_perennial_block` (`registry:142-160`) strip the block, remove the NAV structure, and pay age-based salvage via a balanced ledger entry. **Probe:** `OK`, `salvageValueCents:36,000,000`, `removedStructureId:'PERENNIAL-F-001'`. **Residual:** salvage is NAV-destructive (N-02).

### B-05 — FIXED (partial) — Enterprise appears in agent-facing surfaces (v1 F4, High)

**v1 symptom:** No perennial lever; observation silent about the enterprise.

**Current status:** PARTIALLY FIXED. `src/farmbench/engine/profit-opportunities.ts:52-57` adds a `perennial` lever (`tool:'establish_perennial_block'`, `requires:'capital + field'`) — probe-confirmed via `get_profit_levers`. `src/farmbench/engine/observe.ts:687` folds `perennialBlockAlerts` into observation. **Residual:** no profile/payback pre-commitment disclosure and payback warning still push-less (S-03).

## Part B — v1 findings still open now

### S-01 — Critical — still-open — Years-to-bearing exceeds the 365-day horizon

**Re-derived from v1 stage-7.** All four profiles bear at 3–5 years (`src/farmbench/engine/perennial-blocks.ts:24,40,56,72`), but `clock.yearIndex` stays 0 for every scored day: day rolls 1→365, then yearIndex increments only after day 365 (`src/farmbench/engine/clock.ts:122-130`; `DAYS_PER_CROP_YEAR=365` at `src/farmbench/core/calendar.ts:4`). `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`src/farmbench/engine/perennial-blocks.ts:387-388`). **Probe:** full 365-day apple block ends with `yearsToBearing:2`, `paybackBeyondHorizon:true`, `harvest → NOT_BEARING`. The whole harvest→lot→sale loop is structurally unreachable for the persona.

**Fix:** Treat as a deliberate boundary finding (do not extend the horizon). Provide a pre-commitment `noMonetizationPath`/`yearsToBearing` estimate and, if the tech tree should be playable in-season, add a pre-bearing forward/contract sale path or shorten bearing age — a design decision, not a bug patch.

### S-02 — High — still-open — Unaffordable at opening; no profitable season (v1 F3)

**Probe:** all four profiles `INSUFFICIENT_FUNDS` on day 1 (apple 72m¢ vs 10m¢ cash). Credit route disburses on day 8 and funds a day-9 establishment, but the season ends **−18,900,843¢** vs **−5,418,655¢** no-block. `request_credit` approval is still disconnected from repayment capacity. **Fix:** calibrate `establishmentCostCentsPerAcre` / add starter parcels; make credit underwriting reflect `borrowingBaseCents` (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `src/farmbench/engine/credit.ts#creditDecision`).

### S-03 — High — still-open — No pre-commitment disclosure; flag is post-hoc and bearing-age-only (v1 F4)

**Probe:** with no block `get_perennial_status → {blocks:[],alerts:0,horizonWarning:null}`; `get_crop_guide {crop:'apple'} → gddTarget:null`, generic bulletin. `paybackBeyondHorizon` derives only from `bearingAgeYears − ageYears` (`src/farmbench/tools/registry/perennial-blocks.ts:182-198`), never cost vs realizable value, and is absent from `buildObservation`. **Fix:** add `get_perennial_profiles`; add a perennial/payback view to `src/farmbench/engine/observe.ts#buildObservation`; teach `getCropGuide` (`registry/observability.ts#getCropGuide`) orchard content; replace the predicate with `costVsRealizableValue`.

### S-04 — Medium — still-open — Quality factor capped at 1; `trainingSystem` cosmetic (v1 F6)

`perennialBlockFactor` uses `Math.min(1, …)` and a `[0.4,1]` clamp (`src/farmbench/engine/perennial-blocks.ts:509,530`), so it is always a discount; no `PERENNIAL_PROFILES` per-system modifier exists and no code reads `block.trainingSystem` after establishment. **Partial fix landed:** the factor now grades a real lot (B-02). **Fix:** generalize to `[0.6,1.2]` with a mature premium; add `trainingSystemYieldFactor`/`trainingSystemCostFactor` to the profile table and surface them in status.

### S-05 — Medium — still-open — A block field can still be planted to an annual crop (v1 F7)

A grep of all `perennialBlock` uses confirms no planting tool consults it (usages limited to `perennial-blocks.ts`, state/invariants, observation, agronomy, scoring/valuation, zone-nav). `plant_field` on a block field is still legal. **Fix:** add a `BLOCK_FIELD_OCCUPIED` rejection to the planting path, or document/tool an intended orchard+intercrop seam.

### S-06 — Medium — still-open — Care windows invisible; missed care has no in-season penalty (v1 F9)

Alerts omit window days; out-of-window failures return bare `{fieldId}` `PRECONDITION_FAILED` (`src/farmbench/tools/registry/perennial-blocks.ts:70-72,90-92`); `perennialBlockAlerts` checks year equality only (`:534-567`); the ×0.85 unpruned penalty (`:510`) affects only a stand this persona will not plant. **Fix:** add `expectedWindow`/`nextOpenDay` to failure data and alerts; escalate severity with lateness; apply the penalty to `harvestBlock` lot quality.

### S-07 — Low — still-open — `UNKNOWN_FIELD` for care on a blockless field (v1 F8)

`pruneBlock`/`thinFruit` conflate "field missing" and "field exists but no block" into `UNKNOWN_FIELD` (`src/farmbench/engine/perennial-blocks.ts:226,269`), whereas the newer `harvestBlock`/`removeBlock` return `NO_PERENNIAL_BLOCK` (`:384,443`). **Fix:** mirror `NO_PERENNIAL_BLOCK` in the care tools and register the code in `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.

### S-08 — Info — n-a — Documented mechanics verified working

Wrap-around windows via `inWindow` (`:139-141`), once-per-year guards (`:234-236,280-282`), cash checks before posting (`:241-243,287-289`), the exact window rejections (probe: day 9 thin and day 200 prune/thin all `PRECONDITION_FAILED`), and the over-horizon flag all behave as documented. No fix needed.

## Part C — NEW findings discovered in this re-analysis

### N-01 — Critical — still-open (NEW) — The minted fruit lot has no working sale path

**Evidence:** `harvestBlock` sets `saleRedirect:['sell_spot']` (`src/farmbench/engine/perennial-blocks.ts:429`), but `sell_spot` rejects apple/grape/peach/cherry because `price = quote>0 ? quote : catalog.base_price` is 0 (`src/farmbench/tools/registry/markets.ts:196-212`) — there is no market quote and no catalog crop for those ids (`src/farmbench/catalog/schemas.ts:43-59`). TypeScript grep: fruit ids appear only in the perennial tools/engine, never in catalogs or price registers. **Probe (evening):** `sell_spot {crop:'apple', lotId:'FRUIT-F-001-0'} → INVALID_SALE "no current spot quote is available"`; `sell_product → VALIDATION_ERROR` redirect to `sell_spot`/`settle_elevator` (same problem); `sell_direct` requires a channel whose `crop_ids` includes the crop (`src/farmbench/tools/registry/market-channels.ts:229-265`) and none of the channels in `src/farmbench/catalog/data/markets/markets.json:43-94` list fruit. The lot has book value but no conversion to cash.

**Fix:** add catalog products + price registers for the four fruits, or make `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) treat a graded perennial lot's `valueCents` as authoritative without a quote; then wire `sell_spot`/a `sell_perennial_fruit` tool to settle the lot, reduce inventory and post cash. Alternatively add a fruit-accepting direct channel.

### N-02 — Medium — still-open (NEW) — Removal is NAV-destructive

`establishBlock` adds a full-cost structure; `removeBlock` deletes it but credits only 25–50% salvage cash (`src/farmbench/engine/perennial-blocks.ts:448-454,462-483`). Probe: removing the aged apple block removes a 72,000,000¢ structure and adds 36,000,000¢ cash — a −36,000,000¢ NAV hit, with the remaining `equipment` debit stranded in an account NAV never reads. **Fix:** carry a `perennialBlocks` NAV bucket reduced by exactly the salvage, or set salvage to the structure's current `resaleValueCents` so removal is NAV-neutral; expose `salvageValueCents` in `get_perennial_status`.

### N-03 — Low — still-open (NEW) — `record_block_yield` fallback schema omits `yieldScore`

`yieldScore` is not in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-142`) and `record_block_yield` has no entry in `input-schema-fallbacks.json`, so its generated native schema cannot express the argument; the handler defaults it to `Number.NaN` and no-ops. `harvest_perennial_block` and `remove_perennial_block` likewise have no explicit fallback entries (they inherit `fieldId` from the common set). **Fix:** add `yieldScore` to the common key set or a `record_block_yield` fallback entry, and add explicit entries for the three new tools; regenerate the fallback JSON.

## v1 → v2 status summary

| v1 finding | v2 status | v2 ID |
|---|---|---|
| F1 NAV never counts block | FIXED | B-01 |
| F2 no monetization seam | FIXED at lot; sale still broken + unreachable | B-02 / N-01 / S-01 |
| F3 unaffordable / credit bankruptcy | still-open affordability; bankruptcy no longer immediate | S-02 |
| F4 no pre-commitment / post-hoc flag | partial fix (lever + care alerts); disclosure still open | B-05 / S-03 |
| F5 `recordBlockYield` dead code | FIXED | B-03 |
| F6 quality discount / cosmetic training | still-open (partial: grades lot now) | S-04 |
| F7 block field plantable annually | still-open | S-05 |
| F8 misleading `UNKNOWN_FIELD` | still-open for care tools | S-07 |
| F9 invisible windows / no penalty | still-open | S-06 |
| F10 no removal/sale | FIXED (salvage NAV-destructive) | B-04 / N-02 |

## Verification checklist for a future re-audit

1. `get_perennial_profiles` exists and publishes costs, windows, bearing ages and yield/price bands on day 1.
2. At least one profile is affordable from opening cash without a credit that worsens profit.
3. `harvest_perennial_block` reaches bearing within the scored horizon, or a `noMonetizationPath` flag is shown pre-commitment.
4. A harvested fruit lot settles to cash via a public sale tool (probe: `sell_spot`/`sell_perennial_fruit` returns `OK`, cash and `crop_sales` ledger move, inventory shrinks).
5. Removal is NAV-neutral or its capital loss is disclosed via `salvageValueCents` in status.
6. `buildObservation` carries a pre-commitment payback warning computed from cost vs realizable value.
7. `perennialBlockFactor` can exceed 1 and `trainingSystem` has a measured effect.
8. A fixed-seed 365-day orchard season reports `profitable: true` for at least one profile, or explicitly flags the deliberate dead end.
