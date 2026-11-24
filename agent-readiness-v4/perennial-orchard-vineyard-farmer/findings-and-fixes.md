# Findings and fixes — perennial orchard / vineyard farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`NEW`/residual finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = profitable one-season orchard impossible or run terminates; **High** = major capability/economic gap; **Medium** = bounded mechanic/discovery gap; **Low** = hygiene/advisory polish. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## S-01 — Critical — still-open (design) — Years-to-bearing exceed the scored horizon

**Current evidence.** `PERENNIAL_PROFILES` bear at 4/3/3/5 years for apple/grape/peach/cherry (`src/farmbench/engine/perennial-blocks.ts:26,42,58,74`), while `clock.yearIndex` stays 0 across a 365-day run. `harvestBlock` rejects `age < bearingAgeYears` with `NOT_BEARING` (`:402`). The loop is disclosed pre-commitment: `get_perennial_profiles.noMonetizationPath: profile.bearingAgeYears > 1` (`src/farmbench/tools/registry/perennial-blocks.ts:268`) and `get_perennial_status.paybackBeyondHorizon` (`:339`). Source-verified, runtime not re-probed.

**Fix.** Treat as a deliberate boundary finding; do not extend the horizon. Keep the disclosure. If product decides the tree should be playable in-season, add a pre-bearing forward/contract sale path or shorten `bearingAgeYears` — a design decision, not a bug patch.

## S-02 — High — still-open (external data) — Unaffordable at opening

**Current evidence.** Establishment costs are 1.5–2.2m¢/acre (`src/farmbench/engine/perennial-blocks.ts:28,44,60,76`) against ~10m¢ opening cash on one 40-acre field. The v3 *benchmark* profitability half of this finding is only **PARTIAL**: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable (seed 1 `profitable: false` at −478,835¢; seeds 2–3 +945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold and `:40-55` fails closed when a flag disagrees with recomputed profit — honesty, not an all-seeds profitability rule. No orchard profile is affordable from opening cash and no orchard-specific profitable band exists. Source/artifact-verified, runtime not re-probed.

**Fix.** Calibrate `establishmentCostCentsPerAcre`/yield/price bands in `PERENNIAL_PROFILES`, or add starter parcels/staged per-acre establishment; make `request_credit` underwriting reflect borrowing base rather than scheduling any requested amount. Needs external economic data.

## V3-01 — Medium — still-open — Training factors published but not applied; status salvage overstates

**Current evidence.** `TRAINING_SYSTEM_FACTORS` is referenced only in the tool registry (`src/farmbench/tools/registry/perennial-blocks.ts:270-274,311,334-335`); `establishBlock` charges the flat profile cost and `perennialBlockValueCents`/`harvestBlock` ignore the factor (`src/farmbench/engine/perennial-blocks.ts`). `get_perennial_status` multiplies salvage by `costFactor` while `removeBlock` credits the flat book value. Source-verified, runtime not re-probed.

**Exact fix.** Move factor handling into the engine: multiply establishment cost and block value by `costFactor` and harvest `quantityLb` by `yieldFactor`; delete the display-only multiplication at `registry/perennial-blocks.ts:311-325`. Add a test that status `salvageValueCents === removeBlock.salvageValueCents` for all four systems.

## V3-03 — Low — still-open (residual of S-03) — Payback warning not pushed to observation

**Current evidence.** `buildObservation` folds care alerts (`src/farmbench/engine/observe.ts`) but has no perennial/payback field; the over-horizon verdict is only available by calling `get_perennial_status`/`get_perennial_profiles`. Source-verified, runtime not re-probed.

**Exact fix.** Add a `perennial`/`paybackBeyondHorizon` alert in `buildObservation` sourced from the predicate at `src/farmbench/tools/registry/perennial-blocks.ts:339`.

## V3-02 — Low — FIXED — Depleted fruit lot no longer persists

**Current evidence.** `consumeInventoryQuantity` now returns `inventory.filter((candidate) => candidate.id !== lotId)` when the full lot is consumed (`src/farmbench/engine/storage-logistics.ts:348-374`), so a fully sold fruit lot is removed from inventory. The original zero-quantity-record finding is closed. Source-verified, runtime not re-probed. **Fix:** none; keep a regression asserting no depleted lot remains.

## S-03 — High — FIXED — Pre-commitment disclosure

**Current evidence.** `get_perennial_profiles` publishes bearing age, care windows, costs, price/yield bands, `noMonetizationPath` and training factors (`src/farmbench/tools/registry/perennial-blocks.ts:238-288`); `get_crop_guide` emits a perennial bulletin; `get_perennial_status` computes cost-vs-realizable and `paybackBeyondHorizon` (`:326-345`). Residual V3-03 above. **Fix:** none beyond the observation push.

## S-04 / S-05 / S-06 / S-07 — FIXED

- **S-04:** `perennialBlockFactor` is bounded and can exceed 1 (`src/farmbench/engine/perennial-blocks.ts:592+`); training-system residual is V3-01.
- **S-05:** `plant_field` refuses block fields with `BLOCK_FIELD_OCCUPIED` + `enablingTool: 'remove_perennial_block'`.
- **S-06:** `careWindowData` returns expected/window/next-open; `perennialBlockAlerts` adds lateness severity; the unpruned factor reaches the lot.
- **S-07:** care tools return `NO_PERENNIAL_BLOCK`, registered in `src/farmbench/tools/tool-codes.ts`.

## N-01 / N-02 / N-03 — FIXED

- **N-01:** `harvestBlock` redirects to `sell_perennial_fruit`; `sellPerennialFruitLot` settles a graded lot at book value (`src/farmbench/engine/perennial-blocks.ts`). Newly landed: fruit sales now also pass `lienSaleGuard` (`perennial-blocks.ts:488-489`), so collateralized lots cannot be sold without release.
- **N-02:** `removeBlock` credits full book-value salvage; NAV-neutral.
- **N-03:** `yieldScore`/`trainingSystem`/`cropLoadPct`/`lotId` in `COMMON_TOOL_ARG_KEYS`.

---

## v3 findings now closed by applied fixes

- **V3-02** — depleted fruit lots removed by `consumeInventoryQuantity`.
- (Previously FIXED and re-verified: N-01, N-02, N-03, S-03, S-04, S-05, S-06, S-07.)
- The benchmark profitability blocker embedded in S-02 is **NOT** closed: seed 1 remains unprofitable (2/3 profitable) and no orchard-specific band exists; orchard affordability/in-season economics remain open.

## Recommended fix order

1. V3-01 (apply training factors; align status salvage with removal) — concrete, testable money/state discrepancy.
2. V3-03 (push payback warning into observation) — lets a text-only agent decline the dead end.
3. S-01/S-02 — product/external-data decisions; keep the pre-commitment disclosure intact meanwhile.
