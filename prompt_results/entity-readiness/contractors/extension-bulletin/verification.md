# Verification - `extension_bulletin`

## Method

- Source-only audit of the current workspace: no app run, no dispatcher probe, no live model
  provider, no full test suite, no full check chain (batch re-run rules).
- Design docs: `lat.md/information-programs.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, root `README.md`,
  `CHANGELOG.md`.
- Recorded context: seed `eb-audit-2026`, ruleset `realism_v1`, standard opening scenario,
  365-day horizon. No run executed, so no runtime claim.
- Every material claim is labelled source-verified, source-derived arithmetic,
  committed-artifact or historical.

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas; proves an envelope, not runtime success. |
| committed-artifact | Old report / changelog text (history only). |
| runtime-probed | Not used. |

## What was verified where

- Profile/lookup: `src/farmbench/engine/info-network.ts` 28-146.
- Observation/band: same 404-484, 506-514.
- Tool/schema/handler/queue: `src/farmbench/tools/registry/info-advice.ts` 234-805.
- Persistence: `src/farmbench/engine/info-state.ts` 173-292.
- Signals/sale bridge: `src/farmbench/engine/market-advice.ts` 36-560.
- Night caller: `src/farmbench/engine/finance-system.ts` 197.
- Observation view: `src/farmbench/engine/observe.ts` 156-175, 3430-3552.
- Sale/work-order consumers: `markets-tool-sell-spot.ts` 157, 697; `registry-work-orders.ts` 584-700.
- Invariants: `src/farmbench/engine/state/invariants-extra.ts` 1380-1434.

## Environment limitations

None observed; every path used was readable.

## What could not be verified

- Runtime success of any dispatcher path (not probed).
- Economic value in a played season (no run).
- Terminal state of a fixed-seed 365-day run (no run).

## Reproducing the arithmetic

EB-05 envelope: bias 0.02, accuracy 0.78 -> spread 0.22; quality
clamp(0.78-0.02)=0.76; staleness 1+3*0.15=1.45; so `value/truth in 1.02 +/- 0.22*0.76*1.45 =
1.02 +/- 0.2425`.
