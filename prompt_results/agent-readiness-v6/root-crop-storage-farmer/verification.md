# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/24-root-crop-storage-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior F24-01 used as a lead; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to root storage: `crop-operations`, `crops`, `marketing-channels`, `events-markets`, `enterprise-economics`, `compliance-trade`, `environmental-systems`, `weather`, `finance`, `finance-night`, `scoring`, `state-seams`, `invariants`, `scheduler`, `tool-catalog`, `tool-plumbing`, `tools`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `tools/registry/storage.ts` (`store_root_crop`, root structure creation, paid clamp protection), `engine/crop-quality.ts` (potato blight/cure, sugar beet, stored-lot advance, clamp multipliers), `engine/storage-logistics.ts` (cwt conversions, occupancy, bin prep), `engine/drying.ts`, `engine/market-system.ts` (single-writer exclusion), `engine/agronomy.ts` (Night caller), `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/harvest.ts`, `engine/application-constraints.ts`, `engine/crop-completion-harvest.ts`, `engine/field-history.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `catalog/data/products/seed.json`.

## Verdict basis

- **Technical: Partially functional.** All seven stages have registered entries, live handlers and engine/Night consumers; F24-01 remains High; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- Ventilation (`ventilationOn`) is also a free caller flag affecting the loss factor (1.5x when off, `crop-quality.ts:1458`); it is recorded under F24-01 rather than as a separate finding.
