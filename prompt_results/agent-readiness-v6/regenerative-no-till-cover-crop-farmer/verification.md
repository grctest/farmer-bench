# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit. No test suite, check chain, app run or model provider was used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, read from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior finding id F22-01 used only as a lead, then re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections: `crops`, `crop-operations`, `nutrient-herd-detail`, `land-water`, `environmental-systems`, `enterprise-economics`, `scheduler`, `simulation`, `state-seams`, `marketing-channels`, `finance`, `scoring`, `tool-catalog`, `tool-plumbing`, `tools`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `engine/tillage-policy.ts`, `engine/crop-plan.ts`, `engine/intercropping.ts`, `engine/soil-amendments.ts`, `engine/soil.ts` (cover credit, nutrient application), `engine/crop-operations.ts` (cover termination path), `engine/crop-completion-harvest.ts` (field-stamped postings), `engine/agronomy.ts` (amendment/intercrop/rotation consumers), `engine/agronomy-field-weather.ts`, `engine/scheduler/index.ts` (fuel multiplier, work window), `engine/field-history.ts`, `engine/crop-quality.ts`, `engine/market-sale-paths.ts`, `tools/registry/field-work.ts`, `tools/registry/soil-amendments.ts`, `tools/registry/intercropping.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/registry/machinery/hire-contractor.ts`, `tools/work-order-label-checks.ts`, `engine/state/invariants-extra.ts`.

## Verdict basis

- **Technical: Partially functional.** All seven stages have registered entries, live handlers, engine mutations and consuming agronomy/scheduler paths; two Medium defects remain; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- F22-B is outside the no-livestock persona's own path but inside the cover-crop tech tree it audits.
