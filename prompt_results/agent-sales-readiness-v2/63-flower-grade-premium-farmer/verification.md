# Verification - 63 flower-grade-premium-farmer

## Fixed evidence setup

- Seed: `1` (the prompt's fixed seed). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Florist haircuts present and monotonic: `src/farmbench/engine/grade-discounts.ts:58-64`;
  `DEFAULT_GRADE_DISCOUNT` :73; `CANONICAL_GRADE_DISCOUNTS` :82-83.
- Forwarded table and multipliers: `src/farmbench/engine/market-sale-paths.ts:368-377,
  :385-406, :725-744`.
- Harvest stamp and Night decay: `src/farmbench/engine/crop-quality.ts:873-903,
  :1240-1320`; `src/farmbench/engine/flower-quality.ts:55-130, :153-255`.
- Standing-scaled direct price: `src/farmbench/engine/direct-channels.ts:92-113,
  :208-210`; `src/farmbench/tools/registry/market-channels.ts:959, :1086-1118,
  :1189-1229`.
- Caller marks echoed: `market-channels.ts:919-928`;
  `markets-specialty.ts:1328-1383`; `engine/markets.ts:221-236`;
  `runner/tool-validation.ts:77-105, :286-351`.
- Lot-value cap: `market-sale-paths.ts:474-710`.
- Catalog channel grade rows: `src/farmbench/catalog/data/markets/markets.json:101-127`.
- Downgrade inversion: `markets-specialty.ts:1268-1271`;
  `elevator.ts:317-330`.
- Dead helper: `flower-quality.ts:225-230` (zero callers).
- Standing gap on specialty/demand: `markets-specialty.ts:1363-1417`;
  `flower-enterprise.ts:508-558`.

## What could not be verified

- Any cash, inventory, NAV or standing delta over a 365-day run: dispatcher probes are
  forbidden in this batch.
- The actual price of a `florist_c` versus `florist_a` bunch at the direct channel: read
  from the table and the multiplication order, not observed.
- Whether the dormant `contaminated` branch is ever admitted by a future schema change:
  today it is rejected by the closed Ajv schema.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `flowerLotGrade|persistedFlowerSaleGrade|isFlowerGrade|flowerHarvestGrade|...`,
  `contaminationDowngrade`, `gradeMultiplier|GRADE_MULTIPLIERS|worstGrade`,
  `buyerStandingPriceMultiplier|buyerStanding|HoneyGrade|honeyGrade`,
  `IGNORED_SALE_PRICE_ARGS`, `directPremiumPct|directSalePriceCents|clampStanding`.
- `read` of `lat.md/enterprise-economics.md`, `lat.md/crops.md`,
  `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`,
  `lat.md/catalog-domains.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 7 findings (F63-01 .. F63-07).
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Environment limitations

- The `lat` CLI/MCP is rooted at the session working directory and did not resolve
  FarmerBench sections; the FarmerBench `lat.md` files were read directly instead.
- No `lat check` was run (forbidden by the batch rules and out of scope for this read-only
  audit).
- No source, test, catalog, configuration or `lat.md` file was modified; all writes are
  confined to this directory.
