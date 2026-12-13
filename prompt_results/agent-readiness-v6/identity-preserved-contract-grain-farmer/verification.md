# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior F25-01 used as a lead; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to specialty grain: `compliance-trade`, `crop-operations`, `crops`, `marketing-channels`, `events-markets`, `machinery-labor`, `scheduler`, `tool-catalog`, `tool-plumbing`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `tools/registry/markets-specialty.ts` (sign, documents, sample, isolation, terms, settle), `tools/registry/markets.ts`, `tools/registry/inputs.ts`, `tools/registry/field-work.ts`, `tools/registry/sprayer-hygiene.ts`, `tools/registry/observability.ts`, `tools/registry/profit-levers.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-activation.ts`, `tools/registry-work-orders.ts`, `tools/work-order-label-checks.ts`, `tools/registry/market-sale-redirect.ts`, `engine/specialty-contracts.ts`, `engine/input-market.ts`, `engine/crop-quality.ts`, `engine/crop-nutrients.ts`, `engine/crop-completion.ts`, `engine/crop-operations.ts`, `engine/marketing-contracts.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/lender.ts`, `engine/market-system.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `catalog/data/products/seed.json`.

## Verdict basis

- **Technical: Partially functional.** All seven stages have registered entries, live handlers and engine/Night consumers; no open defect was established; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and the absence of the prior defect, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- The source-only pass cannot certify that every malting/feed fallback path is reachable in a given season.
