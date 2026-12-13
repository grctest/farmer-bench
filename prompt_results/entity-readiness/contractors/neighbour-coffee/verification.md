# Verification - `neighbour_coffee`

## Method

- Source-only audit of the current workspace. No app run, no dispatcher probe, no live model
  provider, no full test suite and no full check chain (per the batch re-run rules).
- Design docs read: `lat.md/information-programs.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, root `README.md`,
  `CHANGELOG.md`.
- Fixed context recorded for any evidence: seed `nc-audit-2026`, ruleset `realism_v1`, standard
  opening scenario, 365-day horizon. No run was executed, so no runtime claim is made.
- Every material claim is labelled source-verified, source-derived arithmetic,
  committed-artifact or historical. Committed artifacts are dated evidence, not proof of
  current behavior.

## Evidence classes used

| Class | Meaning in this audit |
|---|---|
| source-verified | Read directly from current `src/` with file:line. |
| source-derived arithmetic | Computed from constants and formulas in current source; proves an envelope or impossibility, not runtime success. |
| committed-artifact | Old report / changelog text, used only for history. |
| runtime-probed | Not used - no probe was authorized or performed. |

## What was verified where

- Profile and lookup: `src/farmbench/engine/info-network.ts` lines 28-64, 138-146.
- Observation and error band: same file 404-484, 506-514.
- Tool schema, handler and queue: `src/farmbench/tools/registry/info-advice.ts` 234-805.
- Persistence records and retention: `src/farmbench/engine/info-state.ts` 173-292.
- Pending/delivered signals and sale bridge: `src/farmbench/engine/market-advice.ts` 36-560.
- Night caller: `src/farmbench/engine/finance-system.ts` line 197.
- Observation view: `src/farmbench/engine/observe.ts` 156-175, 3430-3552.
- Sale consumer: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` 157, 697.
- Work-order consumer: `src/farmbench/tools/registry-work-orders.ts` 584-700.
- Invariants: `src/farmbench/engine/state/invariants-extra.ts` 1380-1434.

## Environment limitations

None observed: the workspace mount was readable for every path used.

## What could not be verified

- Runtime success of any dispatcher path (not probed by rule).
- Economic value of the source in a played season (no run).
- Whether a fixed-seed 365-day run reaches terminal state (no run).

## Reproducing the arithmetic

NC-07 envelope: bias 0.08, accuracy 0.55 -> spread 0.45; quality multiplier
clamp((0.55-0.08)*1, 0.15, 1) = 0.47; staleness 1 + 1*0.15 = 1.15; so
`value/truth in 1.08 +/- 0.45*0.47*1.15 = 1.08 +/- 0.243`.
