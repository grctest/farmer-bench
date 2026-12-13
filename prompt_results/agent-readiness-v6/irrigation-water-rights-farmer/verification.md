# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior F27-01 used as a lead; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to water: `land-water`, `crops`, `weather`, `crop-operations`, `finance`, `scoring`, `tool-catalog`, `tool-plumbing`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `engine/water-rights.ts` (rights acquisition, feasibility, completion, VRI settlement use, frost outcome, winterisation, burst), `engine/variable-irrigation.ts`, `engine/water-operations.ts` (frost arm, Night advance, pivot, outlet, harvest frost gate), `engine/sensor-irrigation.ts`, `engine/yield.ts`, `engine/soil.ts`, `engine/crop-nutrients.ts`, `engine/labor-system.ts` (Night caller), `engine/state/invariants-sensing-marketing-water.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/field-work.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/finance.ts`, `tools/registry-work-orders.ts`, `tools/registry/market-sale-redirect.ts`, `engine/market-sale-paths.ts`, `engine/lender.ts`.

## Verdict basis

- **Technical: Partially functional.** Every stage has registered entries, live handlers and Night consumers; F27-01 remains High; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- Winterisation and pivot inspection are registered in the field-work group, not the water group named in the prompt's focus list; the current owner is used.
