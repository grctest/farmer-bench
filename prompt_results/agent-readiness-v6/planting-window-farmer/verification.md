# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/28-planting-window-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior V28-01/V28-02 used as leads; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to timing: `crops`, `weather`, `land-water`, `information-programs`, `finance-night`, `crop-operations`, `scheduler`, `tool-catalog`, `tool-plumbing`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `engine/timing-curves.ts`, `engine/phenology.ts`, `engine/crop-zones.ts`, `engine/crop-completion.ts`, `engine/crop-kill-gates.ts`, `engine/water-rights.ts` (frost planting gate), `engine/insurance-engine.ts`, `engine/programs.ts`, `engine/fsa.ts`, `engine/finance/lending-night.ts`, `engine/finance/insurance-night.ts`, `engine/state/invariants-insurance.ts`, `engine/agronomy.ts`, `engine/market-sale-paths.ts`, `engine/scoring.ts`, `core/calendar.ts`, `tools/registry/observability.ts`, `tools/registry/observe.ts`, `tools/registry/field-work.ts`, `tools/registry/insurance.ts`, `tools/registry/finance.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`.

## Verdict basis

- **Technical: Partially functional.** Every stage has registered entries, live handlers and production consumers; both prior findings are resolved; F28-A remains Low; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- The timing curves are calibrated helpers; this audit verifies their consumption, not their calibration accuracy.
