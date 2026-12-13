# Verification - 65-oilseed-sunflower-buyer-farmer

## Fixed evidence setup

- Seed: `1` (the prompt's fixed seed; second seed `2` for direction stability). No run was
  made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Catalog units and handling: `catalog/data/crops/sunflower.json`;
  `catalog/data/grain-handling.json:226-245, :316-337`;
  `catalog/data/markets/markets.json` (`oil_crush`, `florist_direct`, `flower_cull`).
- Price unit resolution: `src/farmbench/engine/markets.ts:311-336, :376-383`.
- Oilseed conversion and callers: `src/farmbench/engine/crop-quality.ts:2556-2573`;
  `crop-completion-harvest.ts:455, :791`; `crop-zone-commit.ts:386`; `drying.ts:728`;
  `tools/registry/storage.ts:2453, :2482`; `tools/registry/markets-tool-sell-spot.ts:487`;
  `tools/registry/market-channels.ts:1162`.
- RMA 30 lb/bu basis: `src/farmbench/engine/calibrated-finance.ts:179-197`.
- Unit leakage guards: `tools/registry/market-channels.ts:596-662`;
  `markets.ts:662-669, :780-784`; `market-sale-paths.ts:283-316`;
  `markets-specialty.ts:1086-1125`.
- Grade and settlement: `market-sale-paths.ts:368-406, :474-710`;
  `specialty-contracts.ts:330-377`; `markets-specialty.ts:1261-1395`.
- Caller marks: `markets.ts:221-236`; `market-channels.ts:919-928`;
  `input-schema-fallbacks.ts:1216-1290`; `runner/tool-validation.ts:157-183, :286-351`.

## What could not be verified

- Any cash, inventory, NAV or standing delta over a 365-day run: dispatcher probes are
  forbidden in this batch.
- Whether the failed-lot helper ever zeroes a live lot: concluded from the gate ordering,
  not executed.
- Second-seed direction stability: the logic is seed-independent, but no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for `oilseedLbPerBushel`,
  `isOilseedWeightLot`, `marketCrop`, `IGNORED_SALE_PRICE_ARGS`, `COMMON_TOOL_ARG_KEYS`.
- A structured read of `src/farmbench/tools/input-schema-fallbacks.json` for the declared
  argument keys of the sale tools.
- `read` of `lat.md/catalog-domains.md`, `lat.md/marketing-channels.md`,
  `lat.md/enterprise-economics.md`, `lat.md/core-primitives.md`,
  `lat.md/crops.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 4 findings (F65-01 .. F65-04).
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
