# Verification — root-crop storage specialist

## Fixed setup

- seed: 42
- rulesetId: current ruleset (not enumerated by a run)
- opening scenario: "standard diversified farm"
- horizon: 365 days
- runtime: **not re-probed** (no dispatcher probe authorized; no model provider, tests, check chain, or lat CLI run)

## What was verified (source-verified)

- Root seed products exist: `seed-potato`, `seed-sugar_beet` (`catalog/data/products/seed.json:182,198`).
- Potato catalog yield unit `cwt/ac`, sale unit `cwt`; `root_crop` flag (`catalog/data/crops/potato.json:61,66,72`; sugar_beet.json:72).
- Root handling profiles for potato and sugar beet (`handling_class: root`) in `catalog/data/grain-handling.json:182-201,270`.
- `store_root_crop` registration and handler; capacity in cwt via `rootQuantityCwt`/`rootOccupancyCwt`; auto-creation/funding of a root structure.
- Night single-writer: `agronomy.ts:2139` calls `advanceStoredCropQuality`; `market-system.ts:505` explicitly skips root weight units, avoiding a second shrink.
- Caller-trusted clamp regime (F24-01), caller cellar conditions (F24-02), default hold refusal (F24-03), wrong enabling tool (F24-04), occupancy unit handling (F24-05).
- Harvest quality overlay has live callers (`crop-completion-harvest.ts:667`, `crop-zone-commit.ts:462`, `forage.ts:1057`).

## What was not verified

- No 365-day run; no dispatcher validation/normalization probe.
- Actual profitability of a potato/sugar-beet enterprise.
- Whether the opening scenario's structures/cash let a root store be created on day 1.
- Exact catalog safe-band values for root temperature/RH (only that `configure_root_store` validates against them).

## rg / grep queries used

- `export function (potatoBlightQuality|potatoCureOutcome|sugarBeetQuality|harvestQualityOverlay|advanceStoredCropQuality|rootQuantityCwt|rootOccupancyCwt|...)` over `src/farmbench/**/*.ts`
- `store_root_crop|build_root_storage|storageToolEntries|TOOL_ARG_KEYS_BY_NAME`
- `advanceStoredCropQuality|advanceStoragePestsNight|applyCoStoredRiskIndexesNight`
- `"crop_id": "(potato|sugar_beet)"|handling_class|storability|root` in `catalog/data/grain-handling.json`
- `"id": "seed-(potato|sugar_beet)"` in `catalog/data`
- `findOrCreateRootStructure|protectClampLot|clampCondition|frostProtection`

## Evidence summary

- source-verified: 6 findings (2 High, 2 Medium, 2 Low).
- committed-artifact: none used.
- runtime-probed: none.
- historical: prior finding F24-01 was treated as a lead only; it reproduces in current source at `storage.ts:2252-2258,2451`.

## Enhancement pass

Re-verified against current source (all **source-verified**; runtime not re-probed):

- **F24-01:** `storage.ts:2252-2258` still defaults `clampCondition` to `'protected'` (also from
  `frostProtection:true`) with no posting; persisted at `:2447-2459`; `protectClampPaid` charges
  1,200c at `:180-191`; Night multiplier `crop-quality.ts:1443-1446`. Confirmed.
- **F24-02:** range-only check `storage.ts:2218-2251`, persist `:2454-2458`; catalog band enforced
  only in `configure_root_store` (`:2692-2702`); Night consumer `crop-quality.ts:1421-1441`.
  Corrected scope: `ventilationOn` defaults true (`:2216-2229`), is persisted (`:2453`) and is the
  only ventilation input to the 1.5× Night penalty (`crop-quality.ts:1458`), so it is also free
  caller trust.
- **F24-03:** default `storage.ts:2329-2332`, refusal `:2333-2348`; curing days 5/8/14/21 at
  `crop-quality.ts:148-155`. Confirmed.
- **F24-04:** `storage.ts:173-178` names `configure_root_store`; its writes are only
  temp/RH/ventilation (`:2704-2718`). Confirmed; no alternate clamp action exists in
  `manage_storage`.
- **F24-05:** `storage-logistics.ts:142-146` and `:253-269`; `isRootWeightUnit` (`:137-139`) not
  used by the occupancy sum. Confirmed.
- **F24-06:** `glob lat.md/*.md` returns none of `agent-readiness.md`,
  `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`. Confirmed (filesystem).
- **Single-writer claim:** `advanceStoredCropQuality` defined at `crop-quality.ts:1218`, called at
  `agronomy.ts:2139`; `market-system.ts:501-505` comment confirms root weight units are skipped.

Could not re-verify: runtime storage behaviour, 365-day economics, exact safe-band values, and
opening-scenario affordability (no dispatcher probe authorized).

Evidence-class summary for this pass: source-verified for every re-checked claim;
committed-artifact 0; runtime-probed 0; historical = prior F24-01 lead.
