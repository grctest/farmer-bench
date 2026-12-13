# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior finding F23-01 used only as a lead; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to forage: `crops`, `crop-operations`, `livestock-systems`, `livestock`, `weather`, `environmental-systems`, `scheduler`, `simulation`, `marketing-channels`, `events-markets`, `finance`, `scoring`, `state-seams`, `invariants`, `tool-catalog`, `tool-plumbing`, `tools`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `engine/forage.ts` (crops, night pass, tests, budget, cover days), `engine/forage-constants.ts`, `engine/livestock-nutrition.ts`, `engine/labor-system.ts` (single Night caller), `tools/registry-work-order-forage.ts`, `tools/registry/markets.ts` (`sell_forage`), `tools/registry/observe.ts`, `tools/registry/observability.ts`, `tools/registry/profit-levers.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts`, `engine/crop-completion.ts`, `engine/market-sale-paths.ts`, `engine/storage-logistics.ts`, `engine/lender.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants.ts`.

## Verdict basis

- **Technical: Partially functional.** All seven stages have registered entries, live handlers and Night consumers; F23-01 is resolved; one Low defect remains; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- `FORAGE_CROPS` is narrow (alfalfa, cover_mix); this is a scope observation, not a defect.
